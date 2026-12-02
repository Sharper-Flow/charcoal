export function toolCall(name: string, args: Record<string, unknown>) {
  const names: Record<string, string> = {
    start: "subject/list", resume: "subject/resume", check_confirmation: "subject/check_confirmation",
    create_subject: "record/create", rename: "record/rename", abandon: "record/abandon",
    record_draft: "record/draft", submit_candidate: "record/candidate", agree: "record/agree",
    record_question: "record/question", answer_question: "record/answer", record_concern: "record/concern",
    record_requirement: "record/requirement", record_unknown: "record/unknown", record_design: "record/design",
    rework_record: "record/rework", sear_enter_clarify: "record/enter_clarify",
    advance: "record/advance", revisit: "record/revisit", propose_outputs: "output/propose",
    confirm_final: "output/confirm", write_outputs: "output/write",
  };
  const route = name === "cleanup" ? (args.confirm === true ? "record/cleanup" : "subject/cleanup") : name.includes("/") ? name : names[name];
  if (!route) throw new Error(`No tool mapping for ${name}`);
  const [tool, op] = route.split("/");
  return { name: tool, arguments: { ...args, op } };
}
