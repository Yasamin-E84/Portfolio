const RECIPIENT = "yasaminsoraghi@gmail.com";
const SECRET_PROPERTY = "PORTFOLIO_WEBHOOK_SECRET";

function doPost(event) {
  try {
    const input = JSON.parse(event && event.postData ? event.postData.contents : "{}");
    const expected = PropertiesService.getScriptProperties().getProperty(SECRET_PROPERTY) || "";
    if (!expected || !constantTimeEqual(String(input.secret || ""), expected)) {
      return json({ ok: false, code: "unauthorized" });
    }

    const name = clean(input.name, 100);
    const email = clean(input.email, 254).toLowerCase();
    const message = clean(input.message, 4000);
    const locale = input.locale === "fa" ? "fa" : "en";
    const id = clean(input.id, 80);
    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 20) {
      return json({ ok: false, code: "invalid_message" });
    }

    const body = [
      "A new message arrived through Yasamin Soraghi’s portfolio.",
      "",
      "Name: " + name,
      "Email: " + email,
      "Language: " + locale,
      "Message ID: " + id,
      "",
      "Message:",
      message,
      "",
      "The message is also stored in the private portfolio admin inbox.",
    ].join("\n");

    MailApp.sendEmail({
      to: RECIPIENT,
      subject: "New portfolio contact message",
      body: body,
      replyTo: email,
      name: "Yasamin Soraghi · Portfolio",
    });
    return json({ ok: true });
  } catch (_error) {
    return json({ ok: false, code: "send_failed" });
  }
}

function clean(value, maxLength) {
  return String(value || "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .trim()
    .slice(0, maxLength);
}

function constantTimeEqual(actual, expected) {
  let difference = actual.length ^ expected.length;
  const length = Math.max(actual.length, expected.length);
  for (let index = 0; index < length; index += 1) {
    difference |= (actual.charCodeAt(index) || 0) ^ (expected.charCodeAt(index) || 0);
  }
  return difference === 0;
}

function json(value) {
  return ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}
