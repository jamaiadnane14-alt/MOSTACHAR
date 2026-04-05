This document describes the required updates to integrate an internal AI Assistant into your existing
Next.js + Supabase + n8n architecture.

1. New Admin Assistant Page
Create a new page for the assistant:
app/admin/assistant/page.tsx
Basic UI structure:
use client;
import { useState } from "react";
export default function AssistantPage() {
 const [query, setQuery] = useState("");
 const [response, setResponse] = useState("");
 const handleAsk = async () => {
 const res = await fetch("/api/assistant", {
 method: "POST",
 body: JSON.stringify({ query }),
 });
 const data = await res.json();
 setResponse(data.response);
 };
 return (

 <div>
 <h1>Assistant</h1>
 <textarea value={query} onChange={(e) => setQuery(e.target.value)} />
 <button onClick={handleAsk}>Ask</button>
 <pre>{response}</pre>
 </div>
 );
}
2. Protect Route (Admin Only)
Update middleware to restrict access:
if (pathname.startsWith("/admin/assistant")) {
 // allow only admin users
}
3. API Route (Core Logic)
Create API route:
app/api/assistant/route.ts
Core backend logic:
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";
export async function POST(req: Request) {
 const { query } = await req.json();
 const supabase = createClient();
 const { data: users } = await supabase.from("profiles").select("*");
 const { data: conversations } = await supabase.from("conversations").select("*");
 const { data: messages } = await supabase.from("conversation_messages").select("*");
 const context = { users, conversations, messages };
 const aiRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
 method: "POST",
 headers: {
 Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
 "Content-Type": "application/json",
 },
 body: JSON.stringify({
 model: "mixtral-8x7b-32768",
 messages: [
 {
 role: "system",
 content: "You are an internal assistant for a Moroccan legal platform."
 },
 {
 role: "user",
 content: `Query: ${query}\nContext: ${JSON.stringify(context).slice(0,10000)}`
 }
 ]
 })
 });
 const aiData = await aiRes.json();
 return NextResponse.json({
 response: aiData.choices[0].message.content,
 });
}
4. Environment Variable
GROQ_API_KEY=your_key_here
5. Add to Sidebar
{
 label: "Assistant",
 href: "/admin/assistant",
}
6. Capabilities
- Analyze users and conversations and take appointements - create legal cases - Detect risky situations - Provide business insights
