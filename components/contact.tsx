"use client";
import useSocials from "@/store/socials";
import { Icon } from "@iconify/react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { create } from "zustand";

interface ContactStore {
  show: boolean;
  predefine?: { title?: string; message?: string };
  open: (predefine?: { title?: string; message?: string }) => void;
  close: () => void;
}

export const useContact = create<ContactStore>((set) => ({
  show: false,
  open: (predefine) => set({ show: true, predefine: predefine }),
  close: () => set({ show: false }),
}));

const email = "haume341@outlook.com";
const services = ["Website", "UI/UX Design", "Branding", "Mobile App", "Other"];
const timelines = ["Rush", "Normal", "Flexible"];
const budgets = ["< $500", "$500 – 1.5k", "$1.5k – 5k", "$5k+", "Not sure"];

// Adımlar tek panelde ince çizgiyle ayrılır, solda adımın ikonu durur (cubidron brief formunun satır dili).
const row =
  "grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3 border-t border-white/10 py-5 sm:grid-cols-[2.5rem_minmax(0,1fr)]";
// neden: ikon başlığın ilk satırıyla hizalı dursun
const rowIcon = "mt-0.5 size-6 text-milk/40 sm:size-7";
const rowTitle = "mb-4 font-semibold text-xl";
const subLabel =
  "mb-2 font-mono text-milk/50 text-xs uppercase tracking-widest";
// neden: native checkbox/radio gizli; seçili durum ve klavye odağı etiketin kendisinde görünür
const chip =
  "cursor-pointer select-none rounded-xl bg-body px-4 py-2.5 font-medium text-base duration-200 ease-in-out hover:bg-white/15 has-checked:bg-white has-checked:text-black has-focus-visible:outline-2 has-focus-visible:outline-white has-focus-visible:outline-offset-2";
// neden: global .text-field panelin içinde fazla iri; aynı alan dili, daha alçak ve sakin
const input =
  "h-13 w-full rounded-xl bg-body px-4 font-medium text-base text-white outline-hidden duration-200 ease-in-out placeholder:text-milk/40 focus:bg-white focus:text-body sm:text-lg";

export default function Contact() {
  const socials = useSocials();
  const contact = useContact();
  // neden: mailto gönderildiğini bildirmez; mail uygulaması açılmazsa adres elle yazılabilsin diye gösterilir
  const [opened, setOpened] = useState(false);
  return (
    <AnimatePresence onExitComplete={() => setOpened(false)}>
      {contact.show && (
        <motion.div
          onClick={() => contact.close()}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          style={{
            backdropFilter: "blur(16px)",
            WebkitBackdropFilter: "blur(16px)",
          }}
          // neden: geniş ekranda form iki sütunla tek ekrana sığar; daha dar ve kısa ekranlarda overlay kendi içinde kayar,
          // Lenis bu kaydırmaya karışmaz
          data-lenis-prevent
          className="fixed inset-0 z-50 flex size-full cursor-zoom-out flex-col items-center overflow-y-auto bg-black/50 p-3 sm:p-6"
        >
          <motion.div
            onClick={(e) => e.stopPropagation()}
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{
              type: "spring",
              damping: 25,
              stiffness: 100,
              delay: 0.1,
            }}
            className="my-auto w-full cursor-default rounded-[1.75rem] bg-dark p-5 shadow-2xl shadow-black/40 sm:w-[44rem] sm:p-8 lg:w-[72rem]"
          >
            <div className="flex items-start justify-between gap-4 pb-5">
              <div className="min-w-0">
                <p className={subLabel}>New project</p>
                <h1 className="font-extrabold text-4xl sm:text-5xl">
                  Start a Project
                </h1>
                {contact.predefine?.title ? (
                  <p className="mt-4 w-max max-w-full rounded-xl bg-about/30 px-3 py-1.5 text-milk">
                    {contact.predefine.title}
                  </p>
                ) : (
                  <p className="mt-3 text-milk/60">
                    Pick what fits, add a few words. Your mail app opens with a
                    ready brief.
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => contact.close()}
                aria-label="Close"
                className="grid size-11 shrink-0 place-items-center rounded-xl bg-body duration-200 hover:bg-white hover:text-black focus-visible:bg-white focus-visible:text-black"
              >
                <Icon icon="ion:close" aria-hidden className="size-6" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                const field = (key: string) =>
                  String(data.get(key) ?? "").trim();
                const name = field("name");
                const brand = field("brand");
                const picked = data.getAll("services").join(", ");
                // neden: seçilmeyen satırlar maile "—" diye girmez; blog fikri gibi projesiz yazışmalarda brief kısa kalır
                const details = [
                  picked && `Services: ${picked}`,
                  field("timeline") && `Timeline: ${field("timeline")}`,
                  field("budget") && `Budget: ${field("budget")}`,
                  field("reference") && `Reference: ${field("reference")}`,
                ].filter(Boolean);
                const subject = `${contact.predefine?.title ?? "Project brief"} · ${name}${brand ? ` (${brand})` : ""}`;
                const body = [
                  "Hi Haume,",
                  "",
                  field("message"),
                  ...(details.length ? ["", "— Brief —", ...details] : []),
                  "",
                  `💬 ${name}${brand ? `, ${brand}` : ""}`,
                ].join("\n");
                // neden: window.open mailto için bazı tarayıcılarda boş sekme bırakıyordu
                window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
                setOpened(true);
              }}
            >
              {/* neden: sıra cubidron brief'iyle aynı (ihtiyaç, kim, anlatım, zaman ve bütçe); geniş ekranda kısa iki adım
              ve uzun iki adım yan yana düşer, satırlar hizalı kalır */}
              <div className="lg:grid lg:grid-cols-2 lg:gap-x-10">
                <fieldset className={row}>
                  <Icon icon="ion:sparkles" aria-hidden className={rowIcon} />
                  <div className="min-w-0">
                    <legend className={`${rowTitle} float-left`}>
                      What do you need?
                    </legend>
                    <div className="clear-both flex flex-wrap gap-2">
                      {services.map((s) => (
                        <label key={s} className={chip}>
                          <input
                            type="checkbox"
                            name="services"
                            value={s}
                            className="sr-only"
                          />
                          {s}
                        </label>
                      ))}
                    </div>
                  </div>
                </fieldset>

                {/* neden: mailto'da yanıt adresi gönderenin kendi maili; e-posta alanı ancak sunucudan gönderimde gerekecek */}
                <div className={row}>
                  <Icon icon="ion:person" aria-hidden className={rowIcon} />
                  <div className="min-w-0">
                    <p className={rowTitle}>Who's asking?</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        name="name"
                        required
                        autoComplete="name"
                        placeholder="Name & Surname"
                        aria-label="Name and surname"
                        className={input}
                      />
                      <input
                        type="text"
                        name="brand"
                        autoComplete="organization"
                        placeholder="Brand (optional)"
                        aria-label="Company or brand"
                        className={input}
                      />
                    </div>
                  </div>
                </div>

                <div className={row}>
                  <Icon
                    icon="ion:chatbubble-ellipses"
                    aria-hidden
                    className={rowIcon}
                  />
                  <div className="flex min-w-0 flex-col gap-2">
                    <label htmlFor="contact-message" className={rowTitle}>
                      Tell me about it
                    </label>
                    <textarea
                      id="contact-message"
                      onChange={(e) => {
                        if (e.target.value.toLowerCase() === "malemin") {
                          e.target.value =
                            "Ayıp ettin B., bunun hala çalışacağını mı sanıyorsun. 😅";
                        }
                      }}
                      defaultValue={contact.predefine?.message}
                      required
                      minLength={10}
                      name="message"
                      placeholder="Goals, audience, anything I should know..."
                      className={`${input} h-auto min-h-28 flex-1 py-3.5`}
                    />
                    <input
                      type="url"
                      name="reference"
                      placeholder="Reference link (optional)"
                      aria-label="Reference link: Figma, Drive or an example site"
                      className={input}
                    />
                  </div>
                </div>

                <div className={row}>
                  <Icon icon="ion:time" aria-hidden className={rowIcon} />
                  <div className="flex min-w-0 flex-col gap-5">
                    <p className={`${rowTitle} mb-0!`}>Timeline & budget</p>
                    <fieldset>
                      <legend className={subLabel}>When</legend>
                      <div className="flex flex-wrap gap-2">
                        {timelines.map((t) => (
                          <label key={t} className={chip}>
                            <input
                              type="radio"
                              name="timeline"
                              value={t}
                              className="sr-only"
                            />
                            {t}
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    <fieldset>
                      <legend className={subLabel}>Budget</legend>
                      <div className="flex flex-wrap gap-2">
                        {budgets.map((b) => (
                          <label key={b} className={chip}>
                            <input
                              type="radio"
                              name="budget"
                              value={b}
                              className="sr-only"
                            />
                            {b}
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-4 border-white/10 border-t pt-6 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="submit"
                  className="flex h-14 items-center gap-2 rounded-xl bg-white px-8 font-semibold text-black text-lg duration-200 ease-in-out hover:bg-about hover:text-white focus-visible:bg-about focus-visible:text-white"
                >
                  Send Brief
                  <Icon
                    icon="ion:arrow-forward"
                    aria-hidden
                    className="size-5"
                  />
                </button>
                <p className="text-milk/50 text-sm">
                  or find me on{" "}
                  {socials.socials.map((social, i) => (
                    <span key={social.name}>
                      {i > 0 && " · "}
                      <a
                        href={social.url}
                        className="text-milk/80 underline-offset-4 hover:text-white hover:underline"
                      >
                        {social.name}
                      </a>
                    </span>
                  ))}
                </p>
              </div>
              {opened && (
                <p role="status" className="mt-4 text-milk/60 text-sm">
                  Your mail app should open with the brief. If it didn't, write
                  to{" "}
                  <a href={`mailto:${email}`} className="text-white underline">
                    {email}
                  </a>
                  .
                </p>
              )}
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
