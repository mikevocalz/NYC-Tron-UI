import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import ts from "@typescript/typescript6";
import { allowedDay, dateBounds, isCivilDay, isCivilTime } from "../src/components/calendar-model.ts";

test("only civil dates and wall-clock times pass inclusive range validation", () => {
  for (const bad of ["", "0000-03-01", "2026-02-29", "1900-02-29", "2026-3-01", "2026-01-33", "2026-10-00"]) assert.equal(isCivilDay(bad), false);
  for (const date of ["0001-01-01", "2000-02-29", "2028-02-29", "9999-12-31"]) assert.equal(isCivilDay(date), true);
  assert.equal(allowedDay("2026-12-01", "2026-12-01", "2026-12-31"), true);
  assert.equal(allowedDay("2026-12-31", "2026-12-01", "2026-12-31"), true);
  assert.equal(allowedDay("2027-01-01", "2026-12-01", "2026-12-31"), false);
  assert.deepEqual(dateBounds({ minimumDate: "2025-01-01", min: "2026-01-01" }), { min: "2025-01-01", max: undefined });
  assert.throws(() => dateBounds({ min: "2026-12-31", max: "2026-12-01" }), /date bounds/);
  assert.throws(() => dateBounds({ min: "2026-02-29" }), /date bounds/);
  assert.deepEqual(["00:00", "23:59", "24:00", "9:30", "09:60", ""].map(isCivilTime), [true, true, false, false, false, false]);
});

test("device adapters round-trip local daylight transitions without turning civil dates into UTC dates", () => {
  const module = new URL("../src/components/calendar-model.ts", import.meta.url).href;
  const code = `import assert from "node:assert/strict";
    import {dayKey,pickerDate,timeKey,pickerTime,isCivilDay} from "${module}";
    for (const d of ["2026-03-08","2026-11-01","2028-02-29","0001-01-01"]) assert.equal(dayKey(pickerDate(d)),d);
    for (const t of ["00:00","09:15","23:59"]) assert.equal(timeKey(pickerTime(t)),t);
    assert.equal(isCivilDay("2011-12-30"),true);
    if (process.env.TZ==="Pacific/Apia") assert.equal(pickerDate("2011-12-30"),undefined);`;
  for (const TZ of ["America/New_York", "America/Los_Angeles", "Pacific/Auckland", "Pacific/Apia", "UTC"]) {
    const result = spawnSync(process.execPath, ["--experimental-strip-types", "--input-type=module", "-e", code],
      { env: { ...process.env, TZ }, encoding: "utf8" });
    assert.equal(result.status, 0, TZ + ": " + result.stderr);
  }
});

function nativeAdapter(platform) {
  const files = new Map();
  const Picker = Symbol("Expo DateTimePicker");
  const TextField = Symbol("kit TextField");
  let required = 0;
  const nodes = {
    "react": { useId: () => "field", useState: init => [init, () => {}] },
    "react-native": { Platform: { OS: platform }, View: Symbol("View") },
    "react/jsx-runtime": { jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }) },
    "@nyc-tron/ui/components/TextField": { TextField },
    "@nyc-tron/ui/components/forms/Field": { Label: Symbol("kit Label") },
  };
  const load = url => {
    if (files.has(url.href)) return files.get(url.href);
    const exports = {};
    const code = ts.transpileModule(readFileSync(url, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
    }).outputText;
    runInNewContext(code, { Date, exports, require: name => {
      if (name.startsWith(".")) return load(new URL(name, url));
      // The shared civil-date model is pure; load its real source.
      if (name === "@nyc-tron/ui/components/forms/civil-date") return load(new URL("../../ui/src/components/forms/civil-date.ts", import.meta.url));
      if (name === "@expo/ui/community/datetime-picker") { required++; return { default: Picker }; }
      assert.ok(nodes[name], "unexpected runtime import " + name);
      return nodes[name];
    } }, { filename: url.pathname });
    files.set(url.href, exports);
    return exports;
  };
  const adapter = load(new URL("../src/components/CalendarDatePicker.native.tsx", import.meta.url));
  return { ...adapter, Picker, TextField, required: () => required };
}

test("Expo hosts use supported modes and disabled/unsupported hosts do not load Expo", () => {
  const selected = [];
  const props = { value: "2026-12-08", label: "Visit date", min: "2026-12-01", max: "2026-12-15", onChange: day => selected.push(day) };
  for (const OS of ["android", "ios"]) {
    const adapter = nativeAdapter(OS);
    const node = adapter.CalendarDatePicker(props).props.children[1];
    assert.equal(node.type, adapter.Picker);
    assert.equal(node.props.presentation, "inline");
    assert.equal(node.props.display, OS === "android" ? "default" : "inline");
    assert.equal(node.props.minimumDate.getDate(), 1);
    node.props.onValueChange(null, new Date(2026, 11, 15, 12));
    node.props.onValueChange(null, new Date(2026, 11, 16, 12));
    assert.equal(adapter.CalendarTimePicker({ ...props, value: "09:30" }).props.children[1].props.mode, "time");
    assert.equal(adapter.required(), 2);
    const fallback = adapter.CalendarDatePicker({ ...props, disabled: true });
    const draft = fallback.type(fallback.props);
    const field = draft.type(draft.props).props.children;
    assert.equal(field.type, adapter.TextField);
    assert.equal(field.props.editable, false);
    assert.equal(adapter.required(), 2);
  }
  assert.deepEqual(selected, ["2026-12-15", "2026-12-15"]);
  for (const OS of ["windows", "macos", "qnx"]) {
    const adapter = nativeAdapter(OS);
    const fallback = adapter.CalendarDatePicker(props);
    const draft = fallback.type(fallback.props);
    const field = draft.type(draft.props).props.children;
    assert.equal(field.type, adapter.TextField);
    assert.equal(field.props.editable, true);
    field.props.onEndEditing({ nativeEvent: { text: "2026-12-12" } });
    field.props.onEndEditing({ nativeEvent: { text: "2026-12-22" } });
    assert.equal(adapter.required(), 0);
  }
  assert.deepEqual(selected, ["2026-12-15", "2026-12-15", "2026-12-12", "2026-12-12", "2026-12-12"]);
});
