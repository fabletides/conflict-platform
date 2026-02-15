import Link from "next/link"

export default function Sidebar() {
  return (
    <div className="w-64 h-screen bg-gray-900 text-white p-4 space-y-4">
      <h2 className="text-xl font-bold">Conflict Translator</h2>

      <Link href="/dashboard">🧠 Dialogue Analysis</Link>
      <Link href="/rewrite">✍️ Rewrite Generator</Link>
      <Link href="/ocr">📸 OCR Upload</Link>
      <Link href="/simulation">🌳 Conflict Simulation</Link>
      <Link href="/training">🤖 Model Training</Link>
    </div>
  )
}
