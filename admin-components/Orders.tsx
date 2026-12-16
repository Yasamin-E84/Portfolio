"use client";
import { useState, useEffect, useCallback } from "react";
import { stages, net, money, type AdminOrder } from "@/lib/enquiry";

import { OrderChat } from "@/components/OrderChat";
import { ScopeSummary } from "@/components/ScopeSummary";
function OrderEditor({
  order: o,
  reload,
}: {
  order: AdminOrder;
  reload: () => void;
}) {
  const [amount, setAmount] = useState(o.amount),
    [status, setStatus] = useState("");
  const currency = o.locale === "fa" ? "IRR" : "USD";

  const [replacement, setReplacement] = useState("");
  const [cents, setCents] = useState(o.usdtCents || 0);
  const [rate, setRate] = useState("");
  const [manual, setManual] = useState(
    o.usdtCents ? String(o.usdtCents / 100) : "",
  );
  async function replaceCode() {
    if (
      !confirm(
        "Verify the requester through the original email. This immediately revokes their current code. Continue?",
      )
    )
      return;
    try {
      const response = await fetch("/api/admin/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "replace",
          id: o.id,
          version: o.version,
        }),
      });
      if (!response.ok) throw Error();
      setReplacement((await response.json()).code);
    } catch {
      setStatus("Refresh this order and try again.");
    }
  }
  const locked = o.payment === "paid" || o.payment === "checking";
  async function save(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const decision =
      (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") || "keep";
    if (
      decision !== "keep" &&
      !confirm(
        decision === "approve"
          ? "Confirm you verified the deposit in your bank, Yekpay or wallet. For crypto, verify the confirmed BEP20 token, destination and full amount in Trust Wallet. This will mark it paid and remove any receipt."
          : "Reject this payment proof?",
      )
    )
      return;
    setStatus("Saving…");
    try {
      const r = await fetch("/api/admin/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: o.id,
          version: o.version,
          amount,
          usdtCents: cents,
          decision,
          destination: data.get("destination") || "",
          stage: data.get("stage"),
          note: data.get("note"),
        }),
      });
      if (r.ok) {
        reload();
        return;
      }
      setStatus(
        r.status === 409
          ? "Order changed. Refresh before editing."
          : "Check the quote amount, payment destination and stage. Confirm payment before delivery.",
      );
    } catch {
      setStatus("Connection failed. Refresh to check status.");
    }
  }
  return (
    <details className="admin-editor">
      <summary>
        <b>
          {o.name} · {o.service}
        </b>{" "}
        {o.stage} / {o.payment} · {currency}{" "}
        {o.lastAuthor === "client" && <b> · Client replied</b>}
      </summary>
      {replacement ? (
        <div role="status">
          <p>
            Old code revoked. Send only to {o.email}, then refresh this order.
          </p>
          <code>{replacement}</code>{" "}
          <a
            href={
              "mailto:" +
              encodeURIComponent(o.email) +
              "?subject=Portfolio%20project&body=" +
              encodeURIComponent(
                (o.locale === "fa"
                  ? "کد خصوصی جدید شما را در جای امن نگه دارید."
                  : "Save your replacement project code privately.") +
                  "\n" +
                  replacement +
                  "\nhttps://yasamin-soraghi.pages.dev/" +
                  o.locale +
                  "/client/",
              )
            }
          >
            Email replacement
          </a>{" "}
          <button onClick={reload}>Done</button>
        </div>
      ) : (
        <button type="button" onClick={replaceCode}>
          Replace lost code
        </button>
      )}
      <form className="desk-admin" onSubmit={save}>
        <a href={"mailto:" + o.email}>{o.email}</a>
        <small>
          {o.id} · {new Date(o.created * 1000).toLocaleString()}
        </small>
        <p dir="auto">{o.brief}</p>
        <ScopeSummary order={o} locale="en" />
        {o.invited && <p>Referral {o.invited} · 5% off</p>}
        <label>
          Stage
          <select name="stage" defaultValue={o.stage}>
            {stages.map((stage) => (
              <option key={stage}>{stage}</option>
            ))}
          </select>
        </label>
        <label>
          Quote before referral discount ({currency})
          <input
            type="number"
            min={0}
            max={1e12}
            value={amount || ""}
            readOnly={locked}
            onChange={(e) => {
              setAmount(Number(e.target.value));
              setRate("");
              setCents(0);
              setManual("");
            }}
          />
        </label>
        <strong>
          Client total · {money(net(amount, o.discount), o.locale)}
        </strong>
        {o.locale === "fa" ? (
          <label>
            Destination card · 16 Latin digits only
            <input
              name="destination"
              dir="ltr"
              autoComplete="off"
              readOnly={locked}
              defaultValue={o.destination}
              maxLength={16}
            />
            <small>
              Leave blank until you agree on payment. Saving a card requests
              payment.
            </small>
          </label>
        ) : locked ? (
          <>
            <input
              type="hidden"
              name="destination"
              value={o.destination ? "yekpay" : ""}
            />
            <small>Payment details locked</small>
          </>
        ) : (
          <label>
            International payment
            <select
              name="destination"
              defaultValue={o.destination ? "yekpay" : ""}
            >
              <option value="">No Yekpay link</option>
              <option value="yekpay">Request payment via Yekpay</option>
            </select>
            <small>
              Web &amp; creative projects · Fatemeh Soraghi. Agree on the exact
              amount and currency before requesting payment.
            </small>
          </label>
        )}
        <label>
          Optional USDT · BNB Smart Chain (BEP20)
          <small>
            Enter the agreed {currency} per USDT to convert the discounted
            total, or enter the final USDT amount below. Leave blank to disable.
            This stays fixed until you revise the quote.
          </small>
          <input
            type="number"
            min="0"
            step="any"
            disabled={locked}
            value={rate}
            placeholder={currency + " per USDT"}
            onChange={(e) => {
              const v = e.target.value;
              setRate(v);
              setManual("");
              setCents(
                +v > 0 ? Math.round((100 * net(amount, o.discount)) / +v) : 0,
              );
            }}
          />
        </label>
        <label>
          Final USDT amount
          <input
            type="number"
            min="0"
            max="1000000"
            step="0.01"
            disabled={locked}
            value={rate ? cents / 100 : manual}
            onChange={(e) => {
              setRate("");
              setManual(e.target.value);
              setCents(Math.round(Number(e.target.value) * 100));
            }}
          />
          {o.txHash && (
            <a
              target="_blank"
              rel="noreferrer"
              href={"https://bscscan.com/tx/" + o.txHash}
            >
              Review transaction on BscScan ↗
            </a>
          )}
        </label>
        <label>
          Client update, agreed scope and delivery dates
          <textarea
            rows={4}
            dir="auto"
            name="note"
            defaultValue={o.note}
            maxLength={1200}
          />
        </label>
        {o.payment === "checking" && !o.txHash && (
          <img
            src={"/api/admin/orders?receipt=" + o.id}
            alt="Private receipt"
            loading="lazy"
          />
        )}
        <div className="admin-editor-actions">
          <button disabled={status === "Saving…"} value="keep">
            Save update
          </button>
          {(o.payment === "checking" ||
            (o.payment === "due" && o.destination && o.locale === "en")) && (
            <button value="approve">Confirm payment</button>
          )}
          {o.payment === "checking" && (
            <button value="reject">Reject proof</button>
          )}
        </div>
        <span role="status">{status}</span>
      </form>
      <OrderChat orderId={o.id} locale="en" admin />
    </details>
  );
}
export function Orders() {
  const [orders, setOrders] = useState<AdminOrder[]>([]),
    [offset, setOffset] = useState(0),
    [message, setMessage] = useState("");
  const load = useCallback(async () => {
    setMessage("Loading…");
    try {
      const r = await fetch("/api/admin/orders?offset=" + offset, {
        cache: "no-store",
      });
      if (!r.ok) throw Error();
      const list = await r.json();
      setOrders(list);
      setMessage(list.length ? "Orders up to date" : "No requests here yet.");
    } catch {
      setMessage("Could not load orders. Check the admin session.");
    }
  }, [offset]);
  useEffect(() => {
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [load]);
  return (
    <section className="admin-panel">
      <header className="admin-collection-head">
        <h2>Project orders</h2>
        <button onClick={() => void load()}>Refresh</button>
      </header>
      <p role="status">{message}</p>
      <div className="admin-collection">
        {orders.slice(0, 30).map((o) => (
          <OrderEditor key={o.id + o.version} order={o} reload={load} />
        ))}
      </div>
      <div className="admin-editor-actions">
        {offset > 0 && (
          <button onClick={() => setOffset(offset - 30)}>Previous</button>
        )}
        {orders.length > 30 && (
          <button onClick={() => setOffset(offset + 30)}>Next</button>
        )}
      </div>
    </section>
  );
}
