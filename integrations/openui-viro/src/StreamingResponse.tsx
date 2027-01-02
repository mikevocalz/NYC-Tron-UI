import React, { useLayoutEffect, useMemo, useRef } from "react";
import {
  Viro3DObject, ViroImage, ViroNode, ViroQuad, ViroVideo, ViroText, ViroClickStateTypes,
  ViroUI, ViroUICard, ViroUIButton, ViroUISlot,
} from "@reactvision/react-viro";
import { parseSpatialResponse, type SpatialLeaf, type SpatialPanel } from "@nyc-tron/openui-spatial/schema";
import { activePage, BODY_FONT, chartRatio, fitMedia, GAP, layoutPanel, LINE_HEIGHT, validPanelSize, validVector, type Row } from "./layout.ts";

import { createViroPanelInputBindings, type PanelInputContext, type SpatialPanelInputEvent, type ViroPanelInputBackend } from "./panel-input.ts";
export type { SpatialPanelInputEvent, ViroPanelInputBackend, ViroPanelInputKind, ViroHandAnchors } from "./panel-input.ts";
export { resolveViroHandAnchors } from "./panel-input.ts";

type Vec3 = [number, number, number];
type ImageSource = React.ComponentProps<typeof ViroImage>["source"];
type ModelSource = React.ComponentProps<typeof Viro3DObject>["source"];
type VideoSource = React.ComponentProps<typeof ViroVideo>["source"];
type ModelFormat = React.ComponentProps<typeof Viro3DObject>["type"];
export interface PanelPresentation {
  /** Host-resolved local pose, including head/hand/world anchoring. Never infer headset pose from model output. */
  position: Vec3;
  rotation?: Vec3;
  width?: number;
  height?: number;
  page?: number;
  movable?: boolean;
  resizable?: boolean;
}
export interface AssetContext {
  panelId: string;
  width: number;
  height: number;
  label: string;
}
export type ApprovedAsset =
  | { kind: "image"; source: ImageSource; aspectRatio?: number }
  | { kind: "video"; source: VideoSource; paused: boolean; muted?: boolean; aspectRatio?: number }
  | { kind: "model"; source: ModelSource; modelType: ModelFormat; resources?: ModelSource[]; bounds: Vec3; center?: Vec3; rotation?: Vec3 }
  | { kind: "map" | "volume"; render: (context: AssetContext) => React.ReactNode };
export type AssetKind = "image" | "video" | "model" | "map" | "volume";
export interface SpatialActionRequest { id: string; sourcePanelId: string; targetId: string; operation: "move" | "resize" | "close" | "pin" }
export interface SpatialHost {
  /** Return null until the requested anchor actually exists. Positions are local to the host's scene node. */
  getPanel: (panel: SpatialPanel, index: number) => PanelPresentation | null;
  /** Strict host asset allowlist, never a network URL taken from a model response. */
  resolveAsset: (id: string, kind: AssetKind, panelId: string) => ApprovedAsset | null;
  /** Only true for a runtime with qualified Viro video texture support. */
  videoTextures?: boolean;
  statusPose?: Vec3;
  /** Retained panel IDs owned and visible in this session, never supplied by the generated program. */
  allowedTargetPanelIds?: readonly string[];
  /** Active native input path, known by the host. Do not infer this from a numeric source ID. */
  panelInputBackend?: ViroPanelInputBackend;
  /** Real focus/blur/completed-click proposals on the panel face/content; no app mutation.
   * Native child buttons, resize and drag handles keep their own event handling. */
  onPanelInput?: (event: SpatialPanelInputEvent) => void;
  onAction?: (id: string, panelId: string) => void;
  /** Host must allow the exact action, source, target and operation; absence denies. */
  authorizeSpatialAction?: (action: SpatialActionRequest) => boolean;
  onSpatialAction?: (action: SpatialActionRequest) => void;
  onPageChange: (panelId: string, page: number) => void;
  onDismiss: (panelId: string) => void;
  /** World-space destination of the drag handle; local offset lets the host solve the panel pose. */
  onPanelMove?: (panelId: string, worldGrip: Vec3, localGripOffset: Vec3) => void;
  onPanelResize?: (panelId: string, width: number, height: number) => void;
  onVideoToggle?: (panelId: string, assetId: string, paused: boolean) => void;
  onModelRotate?: (panelId: string, assetId: string, state: number, rotation: number) => void;
  onAssetError?: (panelId: string, assetId: string) => void;
}
export interface ViroSpatialResponseProps {
  response: string;
  /** App-owned stable session turn ID. Required to enable onPanelInput;
   * omitted by older consumers that do not opt into selection. */
  turnId?: string;
  isStreaming: boolean;
  allowedActionIds?: readonly string[];
  /** Host-owned per-turn dismissal tombstones; do not recreate on subsequent chunks. */
  dismissedPanelIds?: readonly string[];
  host: SpatialHost;
}
function authorizeSpatial(host: SpatialHost, request: SpatialActionRequest): boolean {
  try { return host.authorizeSpatialAction?.(request) === true; } catch { return false; }
}
function titleText(s: string, width: number): string {
  const cap = Math.max(6, Math.floor(width / 0.06));
  const codepoints = [...s];
  return codepoints.length <= cap ? s : codepoints.slice(0, cap - 1).join("") + "…";
}
/** Direct ViroText supports bounded clipping on the published Viro 3.6 surface. */
function BoundedText({ text, x = 0, y = 0, width = 0.96, fontSize = 48, lines = 1, maxLines, color, bold = false, align = "left" }: {
  text: string; x?: number; y?: number; width?: number; fontSize?: number; lines?: number; maxLines?: number;
  color?: string; bold?: boolean; align?: "left" | "center" | "right";
}) {
  const { colors } = ViroUI.useTheme();
  const scale = ViroUI.TEXT_SCALE;
  return <ViroText text={text} position={[x, y, 0.004]} scale={[scale, scale, scale]} width={width / scale}
    height={fontSize * 0.013 * lines} maxLines={maxLines ?? lines} textClipMode="ClipToBounds"
    renderingOrder={ViroUI.ORDER.text} shadowCastingBitMask={0}
    style={{ ...ViroUI.textStyle, fontSize, color: color ?? colors.text, fontWeight: bold ? "bold" : "normal", textAlign: align }} />;
}
function Note({ text, width, y = 0 }: { text: string; width: number; y?: number }) {
  return <BoundedText text={titleText(text, width)} width={width} y={y} fontSize={BODY_FONT} lines={1} maxLines={1} align="center" />;
}
function AssetRow({ row, panelId, width, host, isStreaming }: { row: Row; panelId: string; width: number; host: SpatialHost; isStreaming: boolean }) {
  const leaf = row.leaf;
  if (leaf.type === "ImageGallery" && !row.assetId) return <Note text="Image unavailable" width={width} />;
  if (leaf.type !== "Image" && leaf.type !== "ImageGallery" && leaf.type !== "Model3D" && leaf.type !== "Video" && leaf.type !== "Map" && leaf.type !== "Volume") return null;
  const id = leaf.type === "ImageGallery" ? row.assetId! : leaf.assetId;
  const label = leaf.type === "Image" || leaf.type === "ImageGallery" ? leaf.alt : leaf.label;
  const kind: AssetKind = leaf.type === "ImageGallery" || leaf.type === "Image" ? "image" : leaf.type === "Model3D" ? "model" : leaf.type === "Video" ? "video" : leaf.type === "Map" ? "map" : "volume";
  let asset: ApprovedAsset | null = null;
  try { asset = host.resolveAsset(id, kind, panelId); } catch { /* Fail closed. */ }
  const captionY = row.height / 2 - LINE_HEIGHT / 2;
  const usableHeight = Math.max(0.05, row.height - LINE_HEIGHT - GAP);
  const positionY = -row.height / 2 + usableHeight / 2;
  const failed = () => host.onAssetError?.(panelId, id);
  const caption = <Note text={label} width={width} y={captionY} />;
  if (!asset || (asset.kind !== kind && !(kind === "map" && asset.kind === "image") && !(kind === "volume" && asset.kind === "model"))) {
    return <>{caption}<Note text="Asset unavailable" width={width} y={positionY} /></>;
  }
  if (asset.kind === "image") {
    const size = fitMedia(width, usableHeight, asset.aspectRatio);
    return <>{caption}<ViroImage source={asset.source} accessibilityLabel={label} width={size.width} height={size.height} position={[0, positionY, 0.006]} renderingOrder={ViroUI.ORDER.highlight} onError={failed} shadowCastingBitMask={0} /></>;
  }
  if (asset.kind === "model") {
    if (!validVector(asset.bounds) || asset.bounds.some(n => n <= 0) || (asset.center && !validVector(asset.center)) || (asset.rotation && !validVector(asset.rotation))) {
      return <>{caption}<Note text="Model bounds unavailable" width={width} y={positionY} /></>;
    }
    const scale = Math.min(width / asset.bounds[0], usableHeight / asset.bounds[1], 0.30 / asset.bounds[2]) * 0.9;
    const center = asset.center ?? [0, 0, 0];
    return <>{caption}<ViroNode position={[0, positionY, 0.20]} rotation={asset.rotation}>
      <Viro3DObject source={asset.source} type={asset.modelType} resources={asset.resources}
        position={[-center[0] * scale, -center[1] * scale, -center[2] * scale]}
        scale={[scale, scale, scale]} accessibilityLabel={label} onError={failed}
        onRotate={host.onModelRotate ? (state, factor) => host.onModelRotate?.(panelId, id, state, factor) : undefined} />
    </ViroNode></>;
  }
  if (asset.kind === "video") {
    if (!host.videoTextures) return <>{caption}<Note text="Video unavailable on this renderer" width={width} y={positionY} /></>;
    const controls = host.onVideoToggle !== undefined;
    const controlHeight = controls ? 0.16 : 0;
    const size = fitMedia(width, Math.max(0.04, usableHeight - controlHeight), asset.aspectRatio);
    return <>{caption}
      <ViroVideo source={asset.source} accessibilityLabel={label} position={[0, positionY + controlHeight / 2, 0.006]}
        width={size.width} height={size.height} paused={isStreaming || !controls || asset.paused}
        muted={asset.muted ?? true} loop={false} renderingOrder={ViroUI.ORDER.highlight} onError={failed} />
      {controls && <ViroUIButton label={asset.paused ? "Play" : "Pause"} width={Math.min(width, 0.36)} y={-row.height / 2 + 0.068} disabled={isStreaming}
        onPress={() => { if (!isStreaming) host.onVideoToggle?.(panelId, id, !asset.paused); }} />}
    </>;
  }
  // Interactive maps and arbitrary volume nodes are owned by the host's actual Viro integration.
  // They must fit this slot, use its center origin, and implement their own lifecycle / input contract.
  let content: React.ReactNode;
  try { content = asset.render({ panelId, width, height: usableHeight, label }); } catch { return <>{caption}<Note text="Asset unavailable" width={width} y={positionY} /></>; }
  return <>{caption}<ViroNode position={[0, positionY, 0.006]} accessibilityLabel={label}>{content}</ViroNode></>;
}
function ChartRow({ row, width }: { row: Row; width: number }) {
  const { materials } = ViroUI.useTheme();
  if (row.leaf.type !== "Chart" || row.chartIndex === undefined) return null;
  const i = row.chartIndex;
  const value = row.leaf.values[i]!;
  const ratio = chartRatio(row.leaf.values, value);
  const bar = width * 0.48 * Math.abs(ratio);
  return <>
    <BoundedText text={titleText(row.leaf.label + " · " + row.leaf.labels[i]!, width)} width={width} y={0.06} fontSize={BODY_FONT} lines={1} maxLines={1} />
    <ViroQuad width={width} height={0.034} position={[0, 0, 0.003]} materials={[materials.track]} renderingOrder={ViroUI.ORDER.highlight} ignoreEventHandling />
    <ViroQuad width={0.004} height={0.05} position={[0, 0, 0.004]} materials={[materials.ink]} renderingOrder={ViroUI.ORDER.highlight} ignoreEventHandling />
    {bar > 0.0001 && <ViroQuad width={bar} height={0.034} position={[Math.sign(ratio) * bar / 2, 0, 0.005]} materials={[ratio >= 0 ? materials.fill : materials.inkDim]} renderingOrder={ViroUI.ORDER.highlight} ignoreEventHandling />}
    <BoundedText text={String(value)} width={width} y={-0.06} lines={1} maxLines={1} fontSize={BODY_FONT} align="right" />
  </>;
}
function LeafRow({ row, panelId, panelIds, width, host, allowed, isStreaming }: {
  row: Row; panelId: string; panelIds: ReadonlySet<string>; width: number; host: SpatialHost; allowed: readonly string[]; isStreaming: boolean;
}) {
  const leaf: SpatialLeaf = row.leaf;
  const { colors } = ViroUI.useTheme();
  if (leaf.type === "Text" || leaf.type === "Metric" || leaf.type === "Badge") {
    const text = row.text ?? "";
    const lines = text.split("\n").length;
    const color = leaf.type === "Badge" ? leaf.tone === "success" ? colors.success : leaf.tone === "danger" ? colors.danger : colors.text : colors.text;
    return <BoundedText text={text} width={width} fontSize={BODY_FONT} lines={lines} maxLines={lines} color={color} bold={leaf.type !== "Text"} />;
  }
  if (leaf.type === "ActionButton" || leaf.type === "SpatialAction") {
    const request: SpatialActionRequest | undefined = leaf.type === "SpatialAction" ? { id: leaf.id, sourcePanelId: panelId, targetId: leaf.targetId, operation: leaf.operation } : undefined;
    const permitted = () => !isStreaming && allowed.includes(leaf.id) &&
      (request ? panelIds.has(request.targetId) && !!host.onSpatialAction && authorizeSpatial(host, request) : !!host.onAction);
    return <ViroUIButton label={titleText(leaf.label, width - 0.12)} width={width} disabled={!permitted()} onPress={() => {
      if (!permitted()) return;
      if (request) host.onSpatialAction?.(request);
      else host.onAction?.(leaf.id, panelId);
    }} />;
  }
  return leaf.type === "Chart" ? <ChartRow row={row} width={width} /> : <AssetRow row={row} panelId={panelId} width={width} host={host} isStreaming={isStreaming} />;
}
function Panel({ panel, presentation, host, allowed, isStreaming, panelIds }: { panel: SpatialPanel; presentation: PanelPresentation; host: SpatialHost; allowed: readonly string[]; isStreaming: boolean; panelIds: ReadonlySet<string> }) {
  const { colors } = ViroUI.useTheme();
  const width = presentation.width ?? panel.width, height = presentation.height ?? panel.height;
  if (!validPanelSize(width, height)) return null;
  const layout = layoutPanel(width, height, panel.children);
  const page = activePage(presentation.page, layout.pages.length);
  const currentPage = layout.pages[page] ?? [];
  let y = layout.bodyTop;
  return <><ViroUICard width={width} height={height} position={[0, 0, 0]}
    movable={false} resizable={presentation.resizable !== false && !!host.onPanelResize}
    billboard={false} minWidth={0.7}
    onResize={(w, h) => { if (validPanelSize(w, h)) host.onPanelResize?.(panel.id, w, h); }}>
    <ViroUISlot height={height}>
      <ViroNode scale={[layout.scale, layout.scale, layout.scale]} accessibilityLabel={panel.title}>
        <BoundedText text={titleText(panel.title, layout.innerWidth - 0.36)} x={-0.18} y={layout.headerY}
          width={layout.innerWidth - 0.36} fontSize={48} lines={1} maxLines={1} color={colors.text} bold />
        <ViroUIButton label="Close" x={layout.innerWidth / 2 - 0.17} y={layout.headerY} width={0.34} tone="secondary"
          onPress={() => host.onDismiss(panel.id)} />
        {currentPage.length === 0 && <Note text={isStreaming ? "Generating…" : "No content"} width={layout.innerWidth} y={layout.bodyTop - layout.bodyHeight / 2} />}
        {currentPage.map(row => {
          const centerY = y - row.height / 2;
          y -= row.height + GAP;
          return <ViroNode key={row.key} position={[0, centerY, 0]}>
            <LeafRow row={row} panelId={panel.id} panelIds={panelIds} width={layout.innerWidth} host={host} allowed={allowed} isStreaming={isStreaming} />
          </ViroNode>;
        })}
        <ViroUIButton label="Prev" x={-layout.innerWidth / 2 + 0.16} y={layout.footerY} width={0.32} disabled={page === 0} tone="secondary"
          onPress={() => { if (page > 0) host.onPageChange(panel.id, page - 1); }} />
        <BoundedText text={`${page + 1} / ${layout.pages.length}`} width={0.28} y={layout.footerY} fontSize={36} lines={1} align="center" />
        <ViroUIButton label="Next" x={layout.innerWidth / 2 - 0.16} y={layout.footerY} width={0.32}
          disabled={page + 1 >= layout.pages.length} tone="secondary"
          onPress={() => { if (page + 1 < layout.pages.length) host.onPageChange(panel.id, page + 1); }} />
      </ViroNode>
    </ViroUISlot>
  </ViroUICard>
  {presentation.movable !== false && host.onPanelMove && <PanelGrip panelId={panel.id} height={height} onMove={host.onPanelMove} />}
  </>;
}
function PanelGrip({ panelId, height, onMove }: { panelId: string; height: number; onMove: NonNullable<SpatialHost["onPanelMove"]> }) {
  const { materials } = ViroUI.useTheme();
  const last = useRef<Vec3 | null>(null);
  const localGripOffset: Vec3 = [0, -height / 2 - 0.065, 0];
  return <ViroNode position={localGripOffset} accessibilityLabel="Move panel" dragType="ReportOnly"
    onDrag={(world) => { if (validVector(world)) last.current = world; }}
    onClickState={(state) => {
      if (state === ViroClickStateTypes.CLICK_DOWN) last.current = null;
      if (state === ViroClickStateTypes.CLICK_UP) {
        const world = last.current;
        last.current = null;
        if (world) onMove(panelId, world, localGripOffset);
      }
    }}>
    <ViroQuad width={0.28} height={0.035} materials={[materials.inkDim]} renderingOrder={ViroUI.ORDER.highlight} shadowCastingBitMask={0} />
    <ViroQuad width={0.36} height={0.11} position={[0, 0, 0.004]} materials={["viroUIHit"]} renderingOrder={ViroUI.ORDER.highlight} shadowCastingBitMask={0} />
  </ViroNode>;
}

/** Register native handlers only on the existing panel ancestor. ViroCore
 * resolves each event by bubbling it to the first capable ancestor, so
 * nested button, drag and resize handlers retain priority. */
function PanelNode({ panel, pose, turnId, host, children }: {
  panel: SpatialPanel; pose: PanelPresentation; turnId?: string; host: SpatialHost; children: React.ReactNode;
}) {
  const live = useRef<PanelInputContext | null>(null);
  const { onPanelInput, panelInputBackend } = host;
  const enabled = !!turnId && !!onPanelInput;
  // Publish the current callback only after the native tree commits; drop
  // delayed events when the stable panel node unmounts or selection is disabled.
  useLayoutEffect(() => {
    live.current = turnId && onPanelInput ? {
      target: { turnId, panelId: panel.id }, backend: panelInputBackend ?? "unknown", emit: onPanelInput,
    } : null;
    return () => { live.current = null; };
  }, [turnId, panel.id, onPanelInput, panelInputBackend]);
  const bindings = useMemo(() => createViroPanelInputBindings(() => live.current), []);
  return <ViroNode position={pose.position} rotation={pose.rotation}
    onHover={enabled ? bindings.onHover : undefined}
    onGaze={enabled ? bindings.onGaze : undefined}
    onClick={enabled ? bindings.onClick : undefined}>
    {children}
  </ViroNode>;
}

/** Mount inside a Viro scene; this is not a React Native View or a WebView. */
export function ViroSpatialResponse({ response, turnId, isStreaming, allowedActionIds = [], dismissedPanelIds = [], host }: ViroSpatialResponseProps) {
  const parsed = useMemo(() => parseSpatialResponse(response, isStreaming, host.allowedTargetPanelIds), [response, isStreaming, host.allowedTargetPanelIds]);
  const visible = parsed.panels.map((panel, index) => ({panel, index})).filter(({panel}) => !dismissedPanelIds.includes(panel.id));
  const panelIds = new Set([...visible.map(({panel}) => panel.id), ...(host.allowedTargetPanelIds ?? [])].filter(id => !dismissedPanelIds.includes(id)));
  if (!isStreaming && !response.trim()) return null;
  if (!parsed.panels.length && validVector(host.statusPose)) {
    const text = !parsed.valid ? "Response could not be displayed" : isStreaming ? "Generating response…" : "No content";
    return <ViroUICard position={host.statusPose} width={1.1} height={0.32} billboard="y">
      <BoundedText text={text} lines={2} maxLines={2} align="center" />
    </ViroUICard>;
  }
  return <>{visible.map(({panel, index}) => {
    let pose: PanelPresentation | null = null;
    try { pose = host.getPanel(panel, index); } catch { /* Anchor adapters fail closed. */ }
    if (!pose || !validVector(pose.position) || (pose.rotation && !validVector(pose.rotation)) ||
      !validPanelSize(pose.width ?? panel.width, pose.height ?? panel.height)) return null;
    // Keep the enclosing native node mounted across rotation and content updates.
    // The host returns null for dismissed panels, and must abort/discard a cancelled stream.
    return <PanelNode key={turnId ? `${turnId}:${panel.id}` : panel.id} turnId={turnId} panel={panel} host={host} pose={pose}>
      <Panel panel={panel} presentation={pose} host={host} panelIds={panelIds} allowed={allowedActionIds} isStreaming={isStreaming} />
    </PanelNode>;
  })}</>;
}
