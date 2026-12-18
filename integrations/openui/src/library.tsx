import { useContext } from "react";
import { Text, View } from "react-native";
import { createLibrary, defineComponent } from "@openuidev/react-lang";
import { Card } from "@nyc-tron/ui/components/Card";
import { Button } from "@nyc-tron/ui/components/Button";
import { StatCard } from "@nyc-tron/ui/components/data/StatCard";
import { Badge } from "@nyc-tron/ui/components/feedback/Badge";
import { ActionContext } from "./action-context.ts";
import { actionDefinition, badgeDefinition, cardDefinition, isAllowedAction, metricDefinition, rootDefinition, textDefinition } from "./schema.ts";

const text = defineComponent({ ...textDefinition,
  component: ({ props }) => {
    const value = textDefinition.props.safeParse(props);
    return value.success ? <Text {...{ className: "text-base text-text" }}>{value.data.text}</Text> : null;
  },
});
const metric = defineComponent({ ...metricDefinition,
  component: ({ props }) => {
    const value = metricDefinition.props.safeParse(props);
    return value.success ? <StatCard {...value.data} /> : null;
  },
});
const badge = defineComponent({ ...badgeDefinition,
  component: ({ props }) => {
    const value = badgeDefinition.props.safeParse(props);
    return value.success ? <Badge {...value.data} /> : null;
  },
});
const actionButton = defineComponent({ ...actionDefinition,
  component: function ActionButton({ props }) {
    const { streaming, allowedActionIds, onAction } = useContext(ActionContext);
    const value = actionDefinition.props.safeParse(props);
    if (!value.success) return null;
    const { label, id } = value.data;
    const enabled = !!onAction && isAllowedAction(id, allowedActionIds, streaming);
    return <Button title={label} variant="secondary" disabled={!enabled} onPress={() => {
      if (onAction && isAllowedAction(id, allowedActionIds, streaming)) onAction(id);
    }} />;
  },
});
const card = defineComponent({ ...cardDefinition,
  component: ({ props, renderNode }) => {
    const title = typeof props.title === "string" ? props.title.slice(0, 160) : "";
    return <Card className="gap-3">
      {title ? <Text accessibilityRole="header" {...{ className: "text-lg font-semibold text-text" }}>{title}</Text> : null}
      {Array.isArray(props.children) ? renderNode(props.children.slice(0, 16)) : null}
    </Card>;
  },
});
const root = defineComponent({ ...rootDefinition,
  component: ({ props, renderNode }) => (
    <View {...{ className: "gap-3 min-w-0" }}>
      {Array.isArray(props.children) ? renderNode(props.children.slice(0, 24)) : null}
    </View>
  ),
});

export const tronLibrary = createLibrary({
  root: "Root",
  components: [text, metric, badge, actionButton, card, root],
});
