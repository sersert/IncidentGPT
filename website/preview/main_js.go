package main

import "syscall/js"

func main() {
	engine := newEngine()
	worker := js.Global()
	worker.Set("onmessage", js.FuncOf(func(_ js.Value, args []js.Value) any {
		msg := args[0].Get("data")
		out := preview(engine, []byte(msg.Get("json").String()))
		worker.Call("postMessage", map[string]any{
			"id": msg.Get("id").Int(), "mode": out.mode, "llm": out.llm,
			"telegram": out.telegram, "problem": out.problem, "line": out.line,
		})
		return nil
	}))
	worker.Call("postMessage", "ready")
	select {}
}
