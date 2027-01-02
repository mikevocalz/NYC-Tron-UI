/**
 * Incremental JSON decoder for the single-key {"program":"..."} tool input.
 * It consumes only a canonical JSON object (whitespace and escaped string
 * values are supported) and never mistakes an unfinished escape for code.
 * The final parsed tool input is compared to this decoded value by the adapter.
 */
export class ProgramDecoder {
  private state: "prefix" | "string" | "escape" | "unicode" | "suffix" | "done" = "prefix";
  private prefix = 0;
  private hex = "";
  private size = 0;
  public program = "";
  private static readonly grammar = '{"program":"';
  private readonly limit: number;
  constructor(limit: number) { this.limit = limit; }
  get complete() { return this.state === "done"; }
  get empty() { return this.size === 0; }

  push(delta: string): void {
    this.size += delta.length;
    if (this.size > this.limit * 6 + 256) this.invalid();
    for (const ch of delta) {
      if (this.state === "prefix") {
        // Whitespace may surround structural tokens but not split a JSON key.
        if ([0, 1, 10, 11].includes(this.prefix) && /[ \t\r\n]/.test(ch)) continue;
        if (ch !== ProgramDecoder.grammar[this.prefix++]) this.invalid();
        if (this.prefix === ProgramDecoder.grammar.length) this.state = "string";
      } else if (this.state === "string") {
        if (ch === '"') this.state = "suffix";
        else if (ch === "\\") this.state = "escape";
        else if (ch.charCodeAt(0) < 0x20) this.invalid();
        else this.append(ch);
      } else if (this.state === "escape") {
        if (ch === "u") { this.state = "unicode"; this.hex = ""; }
        else {
          const escapes: Record<string, string> = { '"': '"', "\\": "\\", "/": "/", b: "\b", f: "\f", n: "\n", r: "\r", t: "\t" };
          if (!Object.hasOwn(escapes, ch)) this.invalid();
          this.append(escapes[ch]);
          this.state = "string";
        }
      } else if (this.state === "unicode") {
        if (!/^[0-9a-fA-F]$/.test(ch)) this.invalid();
        this.hex += ch;
        if (this.hex.length === 4) {
          this.append(String.fromCharCode(Number.parseInt(this.hex, 16)));
          this.state = "string";
        }
      } else if (this.state === "suffix") {
        if (/[ \t\r\n]/.test(ch)) continue;
        if (ch !== "}") this.invalid();
        this.state = "done";
      } else if (!/[ \t\r\n]/.test(ch)) this.invalid();
    }
  }

  private append(s: string): void {
    this.program += s;
    if (this.program.length > this.limit) this.invalid();
  }
  private invalid(): never { throw new Error("Invalid spatial UI tool input"); }
}
