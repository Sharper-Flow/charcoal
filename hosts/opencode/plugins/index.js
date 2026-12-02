import { Plugin } from "@opencode/plugin"
import { openSubjectContext } from "../../../server/dist/hooks/context.js"

export default Plugin.define({
  id: "charcoal",
  async setup(ctx) {
    await ctx.session.hook("compaction", async (event) => {
      try {
        const session = await ctx.session.get({ sessionID: event.sessionID })
        const context = openSubjectContext(session.location.directory)
        if (context) event.system.push({ type: "text", text: context })
      } catch (error) {
        console.error("Charcoal: could not restore session context; continuing.", error)
      }
    })
  },
})
