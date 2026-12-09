"use client";
import { Icon } from "@iconify/react";
import { type Editor, mergeAttributes } from "@tiptap/core";
import FileHandler from "@tiptap/extension-file-handler";
import Image from "@tiptap/extension-image";
import { NodeSelection, TextSelection } from "@tiptap/pm/state";
import {
  Gapcursor,
  Placeholder,
  TrailingNode,
  UndoRedo,
} from "@tiptap/extensions";
import {
  EditorContent,
  NodeViewWrapper,
  type ReactNodeViewProps,
  ReactNodeViewRenderer,
  useEditor,
} from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import { useEffect, useRef, useState } from "react";
import CalloutView from "@/components/editor-callout";
import { SlashCommand } from "@/components/editor-slash-menu";
import EditorToolbar from "@/components/editor-toolbar";
import { markdownClasses } from "@/components/markdown-classes";
import MarkdownRenderer from "@/components/md-renderer";
import { documentToMarkdown, markdownToDocument } from "@/lib/editor-document";
import { Callout, editorExtensions, RawBlock } from "@/lib/editor-schema";

// Ham blok (ör. tablo) sitede nasıl görünüyorsa öyle ve salt okunur gösterilir.
// Neden: [&>div]:p-0, MarkdownRenderer'ın kendi sayfa dolgusunu iç içe kullanımda sıfırlar.
const RawBlockView = ({ node }: ReactNodeViewProps) => (
  <NodeViewWrapper contentEditable={false} className="[&>div]:p-0">
    <MarkdownRenderer content={node.attrs.source} />
  </NodeViewWrapper>
);

// Neden: Şema modülü React'sız ve DOM'suz kalmalı (dönüştürücü ve testler onu kullanıyor);
// node view'lar ve düzenleme davranışları yalnızca burada eklenir.
const baseExtensions = [
  ...editorExtensions.map((extension) =>
    extension === RawBlock
      ? RawBlock.extend({
          addNodeView: () => ReactNodeViewRenderer(RawBlockView),
        })
      : extension === Callout
        ? Callout.extend({
            addNodeView: () => ReactNodeViewRenderer(CalloutView),
          })
        : extension,
  ),
  UndoRedo,
  // Görsel, ayraç ve ham blok gibi metin konumu olmayan blokların önüne/arkasına imleç koyabilmek için.
  Gapcursor,
  // Belge callout veya kod bloğuyla bitiyorsa altına yazılabilsin diye sona boş paragraf eklenir.
  TrailingNode,
  Placeholder.configure({
    placeholder: ({ node }) =>
      node.type.name === "paragraph"
        ? "Yazmaya başla, bloklar için / yaz…"
        : "",
  }),
];

// Showcase kanvasında (canvas modu) tek başına duran görsel bir modüldür; sitedeki gibi .media sarmalayıcısıyla
// render edilir (md-renderer canvas). Blog editörü şemadaki paragraf sarmalayıcısını kullanmaya devam eder.
// neden Image'in kendisi: şemadaki görsel yalnızca renderHTML'i değiştiriyor; burada o render yerine konur
const canvasExtensions = baseExtensions.map((extension) =>
  extension.name === "image"
    ? Image.extend({
        renderHTML: ({ HTMLAttributes }) => [
          "div",
          { class: markdownClasses.media },
          ["img", mergeAttributes(HTMLAttributes)],
        ],
      })
    : extension,
);

type Upload = (
  formdata: FormData,
) => Promise<{ url: string } | { error: string }>;

const pickImageFiles = (onPick: (files: File[]) => void) => {
  const picker = document.createElement("input");
  picker.type = "file";
  picker.accept = "image/*";
  picker.multiple = true;
  picker.onchange = () => onPick(Array.from(picker.files ?? []));
  picker.click();
};

const findImage = (editor: Editor, src: string) => {
  let found: { pos: number; node: NodeSelection["node"] } | null = null;
  editor.state.doc.descendants((node, pos) => {
    if (node.type.name === "image" && node.attrs.src === src)
      found = { pos, node };
  });
  return found as { pos: number; node: NodeSelection["node"] } | null;
};

// Yeni modülün gireceği yer: belgenin sonu. Neden: TrailingNode sona hep boş bir paragraf koyuyor; modül onun önüne
// girer ki aralarında kanvasta boşluk yapan boş bir metin bloğu kalmasın.
const endPosition = (editor: Editor) => {
  const { doc } = editor.state;
  const last = doc.lastChild;
  return last?.type.name === "paragraph" && !last.content.size
    ? doc.content.size - last.nodeSize
    : doc.content.size;
};

// Üzerine gelinen kök modül: belgedeki yeri ve kanvastaki konumu (araç çubuğu onun hizasında durur)
type Hovered = {
  index: number;
  offset: number;
  top: number;
  left: number;
  width: number;
  height: number;
  radius: string;
  image: boolean;
};

// kanvastaki modül çubuğunun ve boş kanvastaki büyük butonların ortak sınıfı (editor-toolbar'daki butonlarla aynı dil)
const moduleButton =
  "h-10 min-w-10 px-2.5 rounded-xl font-sora text-xl text-white hover:bg-body ease-in-out duration-200 flex items-center justify-center disabled:opacity-30 disabled:pointer-events-none";

// Neden: Bu farklar paylaşılamıyor. Tiptap'te liste maddesi her zaman paragrafla başlar; sitede sıkı maddeler ve
// toggle özeti <p> sınıfı almaz. Task maddesinin markup'ı da Tiptap'in node view'ından geliyor (label > input + div).
// Placeholder ve gap cursor yalnızca editörde var.
const editorOnlyClasses = [
  "outline-none",
  "[&_li>p:first-child]:mb-0 [&_li>p:first-child]:text-[length:inherit] [&_li>p:first-child]:text-inherit",
  "[&_li>div>p:first-child]:mb-0 [&_li>div>p:first-child]:text-[length:inherit] [&_li>div>p:first-child]:text-inherit",
  "[&_ul[data-type=taskList]>li]:flex [&_ul[data-type=taskList]>li]:items-start [&_ul[data-type=taskList]>li]:gap-3",
  "[&_ul[data-type=taskList]_input]:size-5 [&_ul[data-type=taskList]_input]:mt-0.5 [&_ul[data-type=taskList]_input]:accent-works",
  "[&_p.is-empty]:before:content-[attr(data-placeholder)] [&_p.is-empty]:before:text-milk/30 [&_p.is-empty]:before:float-left [&_p.is-empty]:before:h-0 [&_p.is-empty]:before:pointer-events-none",
  "[&_.ProseMirror-gapcursor]:after:border-milk",
  "[&_img[src^='blob:']]:opacity-40 [&_img[src^='blob:']]:animate-pulse",
  // seçili görsel yalnızca editör odaktayken çerçevelenir; gövde görselle başlayınca ProseMirror ilk görseli seçili başlatıyor
  "[&.ProseMirror-focused_.media.ProseMirror-selectednode]:outline-3 [&.ProseMirror-focused_.media.ProseMirror-selectednode]:-outline-offset-3 [&.ProseMirror-focused_.media.ProseMirror-selectednode]:outline-works",
].join(" ");

// gap verilince canvas modu: Behance'teki proje editörü gibi içerik showcase'teki kanvasın birebir aynısında
// düzenlenir (markdownClasses.canvas), modüller arası boşluk canlı gelir. Modül eklemek için kanvasın altında bir çubuk,
// boşken kanvasın ortasında büyük butonlar var; / menüsü ve sürükle-bırak da çalışır. Üzerine gelinen modülün sağında
// taşı/değiştir/sil çubuğu çıkar. gap verilmezse (blog) eski düzen: sitedeki yazı sütunu.

export default function MarkdownEditor({
  name,
  markdown,
  upload,
  gap,
}: {
  name: string;
  markdown: string;
  upload: Upload;
  gap?: number;
}) {
  const canvas = gap !== undefined;
  const [content, setContent] = useState(markdown);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState<Hovered | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [initial] = useState(() => {
    const document = markdownToDocument(markdown);
    return { document, written: documentToMarkdown(document) };
  });

  // Yükleme sürerken görsel, dosyanın blob: önizlemesiyle belgede durur (yazıcı bunu dosyaya hiç yazmaz).
  // Sunucu kalıcı URL'yi dönünce kaynak değiştirilir; hata olursa önizleme kalkar ya da eski görsel geri gelir.
  const sendImage = async (
    editor: Editor,
    file: File,
    preview: string,
    previousSrc?: string,
  ) => {
    const formdata = new FormData();
    formdata.append("file", file);
    const result = await upload(formdata).catch(() => ({
      error: `"${file.name}" yüklenemedi.`,
    }));
    const image = findImage(editor, preview);
    if ("error" in result) setUploadError(result.error);
    // Önizleme bu arada silindiyse yapılacak bir şey yok.
    if (!image) return;
    const tr = editor.state.tr;
    if ("url" in result || previousSrc) {
      tr.setNodeMarkup(image.pos, undefined, {
        ...image.node.attrs,
        src: "url" in result ? result.url : previousSrc,
      });
    } else {
      tr.delete(image.pos, image.pos + image.node.nodeSize);
    }
    // Neden: Kaynak değişimi geri alma geçmişine girmez; tek geri alma görselin eklenmesini/değişmesini geri alır.
    editor.view.dispatch(tr.setMeta("addToHistory", false));
  };

  const insertImages = (editor: Editor, files: File[], position: number) => {
    setUploadError(null);
    const images = files.filter((file) => file.type.startsWith("image/"));
    // Neden: Görsel olmayan dosya için önizleme konmaz; neden reddedildiğini sunucu tek yerden söyler.
    for (const file of files.filter((file) => !images.includes(file))) {
      const formdata = new FormData();
      formdata.append("file", file);
      upload(formdata).then(
        (result) => "error" in result && setUploadError(result.error),
      );
    }
    if (!images.length) return;
    // Neden: Görsel bir blok; metnin ortasına bırakılırsa paragrafı bölmek yerine o paragrafın arkasına eklenir.
    const $position = editor.state.doc.resolve(position);
    const at =
      $position.parent.isTextblock && $position.parent.content.size
        ? $position.after()
        : position;
    const previews = images.map((file) => URL.createObjectURL(file));
    editor
      .chain()
      .focus()
      .insertContentAt(
        at,
        previews.map((src, index) => ({
          type: "image",
          attrs: { src, alt: images[index].name },
        })),
      )
      .run();
    images.forEach((file, index) => {
      sendImage(editor, file, previews[index]);
    });
  };

  const replaceImage = (editor: Editor, file: File) => {
    const { selection } = editor.state;
    if (!(selection instanceof NodeSelection)) return;
    setUploadError(null);
    const preview = URL.createObjectURL(file);
    const previousSrc = selection.node.attrs.src;
    editor
      .chain()
      .focus()
      .updateAttributes("image", { src: preview, alt: file.name })
      .run();
    sendImage(editor, file, preview, previousSrc);
  };

  const [extensions] = useState(() => [
    ...(canvas ? canvasExtensions : baseExtensions),
    SlashCommand.configure({
      pickImage: (editor) =>
        pickImageFiles((files) =>
          insertImages(editor, files, editor.state.selection.from),
        ),
    }),
    FileHandler.configure({
      onDrop: (editor, files, position) =>
        insertImages(editor, files, position),
      onPaste: (editor, files) =>
        insertImages(editor, files, editor.state.selection.from),
    }),
  ]);

  // Neden: Editör dışına bırakılan dosya tarayıcıyı o dosyaya götürüp kaydedilmemiş yazıyı kaybettirmesin.
  useEffect(() => {
    const preventFileDrop = (event: DragEvent) => {
      if (event.dataTransfer?.types.includes("Files")) event.preventDefault();
    };
    window.addEventListener("dragover", preventFileDrop);
    window.addEventListener("drop", preventFileDrop);
    return () => {
      window.removeEventListener("dragover", preventFileDrop);
      window.removeEventListener("drop", preventFileDrop);
    };
  }, []);

  const editor = useEditor({
    extensions,
    content: initial.document,
    // Neden: Next bileşeni önce sunucuda render ediyor; editör yalnızca istemcide oluşturulmalı.
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: `${canvas ? markdownClasses.canvas : markdownClasses.root} ${editorOnlyClasses}`,
      },
    },
    // Neden: ProseMirror başlangıç seçimini belgenin başına koyar; yazı görselle başlıyorsa bu görselin
    // node seçimi olur ve ilk tuş görseli siler. Başlangıç seçimi ilk metin konumuna alınır.
    onCreate: ({ editor }) => {
      const selection = TextSelection.findFrom(
        editor.state.doc.resolve(0),
        1,
        true,
      );
      if (selection)
        editor.view.dispatch(editor.state.tr.setSelection(selection));
    },
    // Neden: Yazılan markdown başlangıçtakiyle aynıysa (ör. değişiklik geri alındıysa ya da yalnızca sona
    // boş paragraf eklendiyse) orijinal metin gönderilir; böylece başlık değişikliği gövdeyi yeniden biçimlendirmez.
    onUpdate: ({ editor }) => {
      // neden: modül taşınınca ya da silinince araç çubuğu eski konumda kalmasın; fare yeniden hareket edince gelir
      setHovered(null);
      const written = documentToMarkdown(editor.getJSON());
      setContent(written === initial.written ? markdown : written);
    },
  });

  // Fare kanvasın üzerindeyken altındaki kök modül bulunur. Araç çubuğunun kendisi ProseMirror kökünün dışında;
  // üzerine gelince modül değişmez.
  const hover = (target: EventTarget) => {
    const frame = canvasRef.current;
    if (!editor || !frame) return;
    const root = editor.view.dom;
    let element = target instanceof HTMLElement ? target : null;
    while (element && element.parentElement !== root)
      element = element.parentElement;
    if (!element) return;
    let next: Hovered | null = null;
    editor.state.doc.forEach((node, offset, index) => {
      if (editor.view.nodeDOM(offset) !== element) return;
      // sondaki boş paragraf yazma yeri; taşınacak ya da silinecek bir modül değil
      if (node.type.name === "paragraph" && !node.content.size) return;
      const box = element.getBoundingClientRect();
      const bounds = frame.getBoundingClientRect();
      const image = node.type.name === "image";
      // neden: çerçeve modülün kendi kutusuna ve köşesine oturur; kanvas genişliğinde köşeli bir çerçeve kanvasın
      // iç payı (--frame) ve yuvarlak görsel köşeleri yüzünden görselden taşıyordu
      const img = image ? element.querySelector("img") : null;
      next = {
        index,
        offset,
        top: box.top - bounds.top - frame.clientTop,
        left: box.left - bounds.left - frame.clientLeft,
        width: box.width,
        height: box.height,
        radius: img ? getComputedStyle(img).borderRadius : "0",
        image,
      };
    });
    setHovered(next);
  };

  // Modülü bir önceki ya da sonraki modülle yer değiştirir; tek adımda geri alınır.
  const move = (direction: -1 | 1) => {
    if (!editor || !hovered) return;
    const { doc } = editor.state;
    const node = doc.child(hovered.index);
    const sibling = doc.child(hovered.index + direction);
    const tr = editor.state.tr.delete(
      hovered.offset,
      hovered.offset + node.nodeSize,
    );
    // silindikten sonra: yukarıda kardeşin başına, aşağıda kardeşin (artık modülün yerinde başlıyor) sonuna
    tr.insert(
      direction === -1
        ? hovered.offset - sibling.nodeSize
        : hovered.offset + sibling.nodeSize,
      node,
    );
    editor.view.dispatch(tr);
    // neden: buton odağı editörden alıyor; Ctrl+Z ile geri alınabilsin diye odak sayfa kaymadan editöre döner
    editor.commands.focus(null, { scrollIntoView: false });
  };

  const remove = () => {
    if (!editor || !hovered) return;
    const node = editor.state.doc.child(hovered.index);
    editor.view.dispatch(
      editor.state.tr.delete(hovered.offset, hovered.offset + node.nodeSize),
    );
    editor.commands.focus(null, { scrollIntoView: false });
  };

  const addButtons = [
    {
      label: "Görsel",
      icon: "ion:image-outline",
      onClick: () =>
        editor &&
        pickImageFiles((files) =>
          insertImages(editor, files, endPosition(editor)),
        ),
    },
    {
      label: "Metin",
      icon: "ion:text",
      onClick: () => {
        if (!editor) return;
        const at = endPosition(editor);
        // sonda boş paragraf varsa oraya yazılır; yoksa yeni paragraf açılır
        if (at === editor.state.doc.content.size)
          editor
            .chain()
            .insertContentAt(at, { type: "paragraph" })
            .focus("end")
            .run();
        else editor.chain().focus("end").run();
      },
    },
    {
      label: "Başlık",
      icon: "ion:text-outline",
      onClick: () => {
        if (!editor) return;
        const at = endPosition(editor);
        editor
          .chain()
          .insertContentAt(at, { type: "heading", attrs: { level: 2 } })
          .focus(at + 1)
          .run();
      },
    },
  ];
  const empty = !content.trim();
  const last = editor
    ? editor.state.doc.childCount -
      (endPosition(editor) === editor.state.doc.content.size ? 1 : 2)
    : 0;

  return (
    <>
      {editor && <EditorToolbar editor={editor} />}
      {editor && !canvas && (
        <BubbleMenu
          editor={editor}
          pluginKey="imageMenu"
          shouldShow={({ state }) =>
            state.selection instanceof NodeSelection &&
            state.selection.node.type.name === "image"
          }
          options={{ placement: "top" }}
          className="bg-dark rounded-2xl p-1.5 shadow-2xl border border-body/60 z-50"
        >
          <button
            type="button"
            onClick={() =>
              pickImageFiles(([file]) => file && replaceImage(editor, file))
            }
            className="h-10 px-3 rounded-xl font-sora text-base font-medium text-white hover:bg-body ease-in-out duration-200"
          >
            Görseli değiştir
          </button>
        </BubbleMenu>
      )}
      {!canvas && (
        // Neden: Editör, formdaki diğer alanlar gibi açık bir yüzeyde durur; boşken de büyük bir tıklama alanı
        // kalsın diye yükseklik ProseMirror kökünün kendisine verilir, böylece boş alana tıklamak imleci içeri koyar.
        // İç boşluğu kökün sitedeki p-6'sı sağlar; bu yüzden kutunun kendi dolgusu yok ve yazı genişliği değişmiyor.
        <EditorContent
          editor={editor}
          className="rounded-3xl bg-body [&_.ProseMirror]:min-h-80"
        />
      )}
      {canvas && (
        // kanvas: showcase'teki gibi dış köşeleri yuvarlak, içi modüllerden oluşur; --pad showcase'le aynı
        // biome-ignore lint/a11y/noStaticElementInteractions: fare yalnızca araç çubuğunun yerini bulur; aynı eylemler / menüsünde ve klavyede var
        <div
          ref={canvasRef}
          onMouseMove={(e) => hover(e.target)}
          onMouseLeave={() => setHovered(null)}
          style={{ "--module-gap": `${gap}px` } as React.CSSProperties}
          className="relative overflow-clip rounded-3xl bg-body [--pad:clamp(1.25rem,3vw,3rem)]"
        >
          {/* Neden: boşken de büyük bir tıklama alanı kalsın diye yükseklik ProseMirror kökünün kendisine verilir */}
          <EditorContent
            editor={editor}
            className={
              empty
                ? "[&_.ProseMirror]:min-h-24"
                : "[&_.ProseMirror]:min-h-48"
            }
          />
          {empty && (
            <div className="grid place-items-center gap-5 px-(--pad) pt-6 pb-16 text-center">
              <p className="font-extrabold text-2xl sm:text-3xl">
                Projeyi oluşturmaya başla
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                {addButtons.map((button) => (
                  <button
                    key={button.label}
                    type="button"
                    onClick={button.onClick}
                    className="grid size-28 place-items-center content-center gap-2 rounded-2xl bg-dark font-medium ease-in-out duration-200 hover:bg-white hover:text-black"
                  >
                    <Icon icon={button.icon} aria-hidden className="text-3xl" />
                    {button.label}
                  </button>
                ))}
              </div>
              <p className="font-light text-milk/60">
                ya da görselleri kanvasa sürükle; birden çok görsel sırayla
                eklenir
              </p>
            </div>
          )}
          {hovered && (
            // modülü çevreleyen çerçeve; araç çubuğu uzun görsellerde ekranda kalsın diye içinde yapışkan
            <div
              style={{
                top: hovered.top,
                left: hovered.left,
                width: hovered.width,
                height: hovered.height,
                borderRadius: hovered.radius,
              }}
              className="pointer-events-none absolute outline-2 -outline-offset-2 outline-works/70"
            >
              <div className="pointer-events-auto sticky top-20 float-right m-3 flex gap-1 rounded-2xl bg-dark/90 p-1.5 shadow-2xl backdrop-blur">
                <button
                  type="button"
                  title="Yukarı taşı"
                  aria-label="Yukarı taşı"
                  disabled={hovered.index === 0}
                  onClick={() => move(-1)}
                  className={moduleButton}
                >
                  <Icon icon="ion:arrow-up" />
                </button>
                <button
                  type="button"
                  title="Aşağı taşı"
                  aria-label="Aşağı taşı"
                  disabled={hovered.index >= last}
                  onClick={() => move(1)}
                  className={moduleButton}
                >
                  <Icon icon="ion:arrow-down" />
                </button>
                {hovered.image && (
                  <button
                    type="button"
                    title="Görseli değiştir"
                    aria-label="Görseli değiştir"
                    onClick={() => {
                      if (!editor) return;
                      editor.commands.setNodeSelection(hovered.offset);
                      pickImageFiles(
                        ([file]) => file && replaceImage(editor, file),
                      );
                    }}
                    className={moduleButton}
                  >
                    <Icon icon="ion:swap-horizontal" />
                  </button>
                )}
                <button
                  type="button"
                  title="Sil"
                  aria-label="Sil"
                  onClick={remove}
                  className={`${moduleButton} hover:bg-red-500!`}
                >
                  <Icon icon="ion:trash-outline" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
      {canvas && !empty && (
        <div className="flex flex-wrap items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-milk/15 p-3">
          <span className="mr-2 font-light text-milk/60">İçerik ekle</span>
          {addButtons.map((button) => (
            <button
              key={button.label}
              type="button"
              onClick={button.onClick}
              className="main-button h-11! sm:h-11! px-4! text-base! bg-dark!"
            >
              <Icon icon={button.icon} aria-hidden />
              {button.label}
            </button>
          ))}
        </div>
      )}
      {uploadError && (
        <div
          role="alert"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-dark rounded-2xl border border-body/60 shadow-2xl py-3 pl-4 pr-2 flex items-center gap-3 font-sora"
        >
          <span className="text-red-300 text-base">{uploadError}</span>
          <button
            type="button"
            onClick={() => setUploadError(null)}
            className="h-10 px-3 rounded-xl text-white hover:bg-body ease-in-out duration-200"
          >
            Kapat
          </button>
        </div>
      )}
      {/* Neden: Kontrollü alan; gizli input'ta defaultValue her render'da değeri sıfırlıyor (React hidden input'un value attribute'unu yazıyor). */}
      <input type="hidden" name={name} value={content} />
    </>
  );
}
