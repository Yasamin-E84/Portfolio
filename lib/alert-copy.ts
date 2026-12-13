export function messageCopy(row: {
  id: string;
  name: string;
  message: string;
  createdAt: number;
}) {
  const chat = row.id.startsWith("chat-");
  const order =
    row.message.startsWith("[Order] ") &&
    row.message.includes(" / " + row.id + " —");
  const receipt =
    row.message.startsWith("[Receipt] ") &&
    row.id.startsWith(row.message.split(" / ")[1]?.split(" ")[0] || "invalid");
  const type = chat
    ? "Project message"
    : order
      ? "New project request"
      : receipt
        ? "Payment receipt"
        : "Contact message";
  return {
    id: "message:" + row.id,
    kind: "message",
    title: type + " from " + row.name,
    body: chat
      ? "Open Orders to read and reply."
      : order
        ? "Open Orders to review the brief."
        : receipt
          ? "Open Orders to review the receipt."
          : "Open your private inbox to read the message.",
    createdAt: row.createdAt,
  };
}
