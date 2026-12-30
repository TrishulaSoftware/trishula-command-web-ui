import CommandDashboard from "@/components/CommandDashboard";
import initialState from "../../public/command_web_state.json";
import type { CommandWebState } from "@/lib/types";

export default function HomePage() {
  return <CommandDashboard fallbackState={initialState as CommandWebState} />;
}
