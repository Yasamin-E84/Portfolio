import {
  money,
  optionsFor,
  estimate,
  services,
  type OrderView,
} from "@/lib/enquiry";
import {
  scopeEstimate,
  scopeOptions,
  validScope,
  type Scope,
} from "@/lib/scope";
import { pick, type Locale } from "@/lib/content";

export function ScopeSummary({
  order,
  locale,
}: {
  order: OrderView;
  locale: Locale;
}) {
  const t = (en: string, fa: string) => pick(locale, en, fa);
  const data: { items: Scope; custom: string; budget?: string } | null =
    order.scope ? JSON.parse(order.scope) : null;
  const items = data && validScope(data.items) ? data.items : null;
  const selection = items
    ? scopeEstimate(items, order.locale, order.extra)
    : null;
  const previous = services.find((v) => v.id === order.service);
  const range =
    selection ??
    (previous ? estimate(previous.id, order.locale, order.extra) : null);
  const extras = (
    items ? scopeOptions(items) : optionsFor(order.service)
  ).filter((o) => o.bit & order.extra);
  return (
    <div className="order-scope">
      <strong>
        {previous?.[locale] || t("Requested work", "جزئیات درخواست")}
      </strong>
      {selection?.lines.map(({ item, qty, amount }) => (
        <div className="price-row" key={item.id}>
          <span>
            {item[locale]} {qty > 1 ? " × " + qty.toLocaleString(locale) : ""}
          </span>
          <bdi>{money(amount, order.locale)}</bdi>
        </div>
      ))}
      {extras.length > 0 && <p>{extras.map((o) => o[locale]).join(" · ")}</p>}
      {data?.custom && <p dir="auto">{data.custom}</p>}
      {data?.budget && (
        <p>
          {t("Budget", "بودجه")} · <bdi>{data.budget}</bdi>
        </p>
      )}
      {range && range.base > 0 && (
        <small>
          {t("Initial estimate", "برآورد اولیه")} ·{" "}
          <bdi>
            {money(range.base, order.locale)} –{" "}
            {money(range.high, order.locale)}
          </bdi>{" "}
          ·{" "}
          <bdi dir="ltr">
            {range.days.toLocaleString(locale)}–
            {range.maxDays.toLocaleString(locale)}
          </bdi>{" "}
          {t("business days", "روز کاری")}
        </small>
      )}
      {data?.custom && (
        <p>
          {t(
            "Custom work is quoted separately.",
            "هزینه درخواست اختصاصی جداگانه برآورد می‌شود.",
          )}
        </p>
      )}
    </div>
  );
}
