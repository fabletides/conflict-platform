import SimulationPanel from "../components/SimulationPanel"
import BranchTreeVisualizer from "../components/BranchTreeVisualizer"

export default function Simulation() {
  const dummySessionId = 1; // TODO: заменить на реальный sessionId из бэкенда или состояния

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold">🌳 Conflict Future Simulation</h1>
      <SimulationPanel sessionId={dummySessionId} />
      <BranchTreeVisualizer />
    </div>
  )
}
