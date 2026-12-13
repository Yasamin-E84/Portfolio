import { useState } from "react";
import { scopeGroups, scopeItems, type Scope } from "@/lib/scope";
import { money } from "@/lib/enquiry";
import { pick, type Locale } from "@/lib/content";

export function ScopePicker({
  items,
  custom,
  locale,
  change,
  setCustom,
}: {
  items: Scope;
  custom: string;
  locale: Locale;
  change: (items: Scope) => void;
  setCustom: (value: string) => void;
}) {
  const t = (en: string, fa: string) => pick(locale, en, fa);
  const [expanded, setExpanded] = useState<string[]>(() =>
    Array.from(
      new Set(
        scopeItems.filter((item) => items[item.id]).map((item) => item.group),
      ),
    ),
  );
  return (
    <>
      <h2>{t("What do you need?", "چه چیزی نیاز دارید؟")}</h2>
      <p>
        {t(
          "Mix features from any section. Remove anything you don’t need, or describe the whole job below.",
          "از هر بخش که می‌خواهید انتخاب کنید، موارد اضافی را بردارید یا کل درخواست را پایین بنویسید.",
        )}
      </p>
      <div className="scope-groups">
        {scopeGroups.map((group) => {
          const list = scopeItems.filter((item) => item.group === group.id);
          const count = list.reduce((a, b) => a + (items[b.id] || 0), 0);
          return (
            <details open={expanded.includes(group.id)} key={group.id}>
              <summary
                onClick={(e) => {
                  e.preventDefault();
                  setExpanded((prev) =>
                    prev.includes(group.id)
                      ? prev.filter((v) => v !== group.id)
                      : [...prev, group.id],
                  );
                }}
              >
                {group[locale]}{" "}
                {count > 0 && <b>{count.toLocaleString(locale)}</b>}
              </summary>
              {list.map((entry) => {
                const qty = items[entry.id] || 0;
                function update(value: number) {
                  const next = { ...items };
                  if (value) next[entry.id] = value;
                  else delete next[entry.id];
                  change(next);
                }
                return (
                  <div
                    key={entry.id}
                    className="scope-item"
                    data-item={entry.id}
                    data-picked={!!qty}
                  >
                    <div>
                      {entry[locale]}
                      <small>
                        {money(locale === "fa" ? entry.irr : entry.usd, locale)}
                      </small>
                    </div>
                    <div className="qty">
                      {qty > 0 ? (
                        <>
                          <button
                            type="button"
                            data-remove
                            aria-label={t("Remove ", "حذف ") + entry[locale]}
                            onClick={() => update(qty - 1)}
                          >
                            −
                          </button>
                          <b>{qty.toLocaleString(locale)}</b>
                        </>
                      ) : null}
                      {entry.max > 1 || !qty ? (
                        <button
                          type="button"
                          data-add
                          disabled={qty >= entry.max}
                          aria-label={t("Add ", "افزودن ") + entry[locale]}
                          onClick={() => update(qty + 1)}
                        >
                          +
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </details>
          );
        })}
      </div>
      <label className="custom-request">
        {t("Something else?", "درخواست دیگری دارید؟")}
        <textarea
          dir="auto"
          rows={3}
          maxLength={1000}
          name="custom"
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          placeholder={t(
            "For example, a custom booking calendar. I’ll quote this part after we chat.",
            "مثلاً یک تقویم اختصاصی رزرو. هزینه این بخش را بعد از گفت‌وگو اعلام می‌کنم.",
          )}
        />
      </label>
    </>
  );
}
