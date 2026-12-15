export type View =
  | { name: "home" }
  | { name: "stats" }
  | { name: "journal" }
  | { name: "tools" }
  | { name: "settings" }
  | { name: "workout"; habitId?: string }
  | { name: "exercise"; id: string }
  | { name: "mobility"; habitId?: string }
  | { name: "stretch"; id: string; habitId?: string }
  | { name: "transform" }
  | { name: "fuel" };

export type MainTab = "home" | "stats" | "journal" | "tools" | "settings";
