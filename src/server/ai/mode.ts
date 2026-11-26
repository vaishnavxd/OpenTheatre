export const aiMode = (): "live" | "demo" => (process.env.AI_MODE === "demo" ? "demo" : "live");
