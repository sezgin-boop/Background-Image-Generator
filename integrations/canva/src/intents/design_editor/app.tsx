import { useFeatureSupport } from "@canva/app-hooks";
import {
  Alert,
  Badge,
  Box,
  Button,
  Column,
  Columns,
  Grid,
  ImageCard,
  Pill,
  Rows,
  Swatch,
  Tab,
  TabList,
  TabPanel,
  TabPanels,
  Tabs,
  Text,
  TextInput,
  Title,
} from "@canva/app-ui-kit";
import {
  BackgroundIcon,
  ImageIcon,
  OpenInNewIcon,
  ReloadIcon,
  SearchIcon,
  UndoIcon,
} from "@canva/app-ui-kit/icons";
import type { ImageRef } from "@canva/asset";
import { upload } from "@canva/asset";
import type { ImageDragConfig } from "@canva/design";
import {
  addElementAtCursor,
  addElementAtPoint,
  getCurrentPageContext,
  setCurrentPageBackground,
  ui,
} from "@canva/design";
import { getPlatformInfo, requestOpenExternalUrl } from "@canva/platform";
import type React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useIntl } from "react-intl";
import * as styles from "styles/components.css";
import type { Me, Usage } from "../../api";
import * as api from "../../api";
import type { Palette, Preset, Size, State } from "../../engine";
import {
  CATEGORIES,
  PALETTE_GROUPS,
  PALETTES,
  PRESETS,
  canDraw,
  copy,
  drawnThumb,
  isProPreset,
  needsWatermark,
  picture,
  presetState,
  remix,
  search,
  startPreview,
  studioUrl,
  thumbUrl,
  withPalette,
} from "../../engine";

/** Pages without a size (whiteboards) get pictures of this size. */
const DEFAULT_PAGE: Size = { width: 1920, height: 1080 };
const PAGE_STEP = 30;
const BRAND = "Hueloop";
const BLANK =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

type Design = { state: State; base: State };
type Notice = {
  tone: "critical" | "warn" | "positive";
  text: string;
  limit?: boolean;
};

const nextFrame = () =>
  new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));

export const App = () => {
  const intl = useIntl();
  const isSupported = useFeatureSupport();
  const canBackground = isSupported(setCurrentPageBackground);
  const addElement = [addElementAtPoint, addElementAtCursor].find((fn) =>
    isSupported(fn),
  );
  const canPay = useMemo(() => getPlatformInfo().canAcceptPayments, []);
  const drawable = useMemo(canDraw, []);

  // ---- The design, with the picks and remixes before it (Undo steps back).
  const [design, setDesign] = useState<Design>(() => {
    const s = presetState(PRESETS[0] as Preset);
    return { state: s, base: copy(s) };
  });
  const past = useRef<Design[]>([]);
  const choose = useCallback((state: State, keepBase = false) => {
    setDesign((d) => {
      past.current.push(d);
      if (past.current.length > 40) past.current.shift();
      return { state, base: keepBase ? d.base : copy(state) };
    });
  }, []);
  const undo = () => {
    const d = past.current.pop();
    if (d) setDesign(d);
  };

  // ---- The page the background is for.
  const [page, setPage] = useState<Size | null>(null);
  const readPage = useCallback(async () => {
    try {
      const d = (await getCurrentPageContext()).dimensions || null;
      setPage(d);
      return d;
    } catch {
      return null;
    }
  }, []);
  useEffect(() => {
    readPage();
    window.addEventListener("focus", readPage);
    return () => window.removeEventListener("focus", readPage);
  }, [readPage]);
  const shape = page || DEFAULT_PAGE;

  // ---- The free allowance and a linked Hueloop account.
  const [me, setMe] = useState<Me | null>(null);
  const [offline, setOffline] = useState(false);
  const refresh = useCallback(async () => {
    try {
      const m = await api.me();
      setMe(m);
      setOffline(false);
      return m;
    } catch {
      setOffline(true);
      return null;
    }
  }, []);
  useEffect(() => {
    refresh();
  }, [refresh]);
  const setUsage = (usage?: Usage | null) => {
    if (usage) setMe((m) => (m ? { ...m, usage } : m));
  };
  const pro = !!me?.pro;

  // ---- Adding the background to the design.
  const [busy, setBusy] = useState<"background" | "add" | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  const fail = (e: unknown) => {
    if (e instanceof api.LimitError) {
      setUsage(e.usage);
      setNotice({
        tone: "warn",
        limit: true,
        text:
          e.reason === "month"
            ? intl.formatMessage(
                {
                  defaultMessage:
                    "You’ve used this month’s {limit} free backgrounds. Hueloop Pro is unlimited.",
                  description:
                    "Shown when the user has used all free backgrounds for the month.",
                },
                { limit: e.usage?.monthLimit ?? 20 },
              )
            : intl.formatMessage(
                {
                  defaultMessage:
                    "You’ve used today’s {limit} free backgrounds. More tomorrow, or go unlimited with Hueloop Pro.",
                  description:
                    "Shown when the user has used all free backgrounds for the day.",
                },
                { limit: e.usage?.dayLimit ?? 5 },
              ),
      });
    } else if (e instanceof api.ServerError) {
      setNotice({
        tone: "critical",
        text: intl.formatMessage({
          defaultMessage:
            "Hueloop couldn’t be reached. Check your connection and try again.",
          description: "Error shown when the Hueloop server can't be reached.",
        }),
      });
    } else {
      setNotice({
        tone: "critical",
        text: intl.formatMessage({
          defaultMessage: "That didn’t work. Please try again.",
          description: "Generic error shown when adding a background fails.",
        }),
      });
    }
  };

  /** Count the background, draw it at the page's size and upload it to Canva. */
  const makeAsset = async (state: State, size: Size): Promise<ImageRef> => {
    const ticket = await api.reserve();
    setUsage(ticket.usage);
    try {
      await nextFrame();
      const pic = picture(state, size, {
        pro: ticket.pro,
        watermark: !ticket.pro && needsWatermark(state),
      });
      const queued = await upload({
        type: "image",
        name: `${state.name || "Background"} · Hueloop`.slice(0, 255),
        mimeType: pic.mimeType,
        url: pic.url,
        thumbnailUrl: pic.thumbnailUrl,
        width: pic.width,
        height: pic.height,
        aiDisclosure: "none",
      });
      return queued.ref;
    } catch (e) {
      if (!ticket.pro) setUsage(await api.release());
      throw e;
    }
  };

  const altFor = (state: State) => ({
    text:
      state.name ||
      intl.formatMessage({
        defaultMessage: "Background",
        description: "Fallback alt text for an added background.",
      }),
    decorative: true,
  });

  const place = async (kind: "background" | "add") => {
    if (busy) return;
    setBusy(kind);
    setNotice(null);
    try {
      const size = await readPage();
      const ref = await makeAsset(design.state, size || DEFAULT_PAGE);
      const altText = altFor(design.state);
      if (kind === "background") {
        await setCurrentPageBackground({
          asset: { type: "image", ref, altText },
        });
      } else if (size && isSupported(addElementAtPoint)) {
        await addElementAtPoint({
          type: "image",
          ref,
          altText,
          top: 0,
          left: 0,
          width: size.width,
          height: size.height,
        });
      } else if (addElement) {
        await addElement({ type: "image", ref, altText });
      }
    } catch (e) {
      fail(e);
    } finally {
      setBusy(null);
    }
  };

  const onDragStart =
    (p: Preset, preview: string) => (event: React.DragEvent<HTMLElement>) => {
      const size = page || DEFAULT_PAGE;
      const k = 180 / Math.max(size.width, size.height);
      const drag: ImageDragConfig = {
        type: "image",
        previewUrl: preview,
        previewSize: {
          width: Math.round(size.width * k),
          height: Math.round(size.height * k),
        },
        fullSize: size,
        resolveImageRef: async () => {
          try {
            return { ref: await makeAsset(presetState(p), size) };
          } catch (e) {
            fail(e);
            throw e;
          }
        },
      };
      if (isSupported(ui.startDragToPoint)) ui.startDragToPoint(event, drag);
      else if (isSupported(ui.startDragToCursor))
        ui.startDragToCursor(event, drag);
    };

  // ---- Account
  const openSite = (url: string) =>
    requestOpenExternalUrl({ url }).catch(() => undefined);
  const getPro = () => openSite(`${HUELOOP_HOST}/#pricing`);
  const [linking, setLinking] = useState(false);
  const link = async () => {
    setLinking(true);
    const failed = (code: string) =>
      setNotice({
        tone: "critical",
        text: intl.formatMessage(
          {
            defaultMessage:
              "Your Hueloop account couldn’t be linked. Please try again. ({code})",
            description:
              "Error shown when linking a Hueloop account fails. {code} is a short technical error code; don't translate it.",
          },
          { code },
        ),
      });
    try {
      if (await api.link()) {
        const m = await refresh();
        if (m && !m.account) failed("not_confirmed");
        else setNotice(null);
      }
    } catch (e) {
      const err = e as { oauthCode?: string; code?: string; message?: string };
      failed(
        String(err?.oauthCode || err?.code || err?.message || "error").slice(
          0,
          60,
        ),
      );
    } finally {
      setLinking(false);
    }
  };
  const unlink = async () => {
    await api.unlink().catch(() => undefined);
    await refresh();
  };

  // ---- Browsing
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [shown, setShown] = useState(PAGE_STEP);
  const list = useMemo(() => search(query, category), [query, category]);
  useEffect(() => setShown(PAGE_STEP), [query, category]);

  const t = {
    background: intl.formatMessage({
      defaultMessage: "Set as page background",
      description:
        "Button that sets the background as the current page's background.",
    }),
    add: intl.formatMessage({
      defaultMessage: "Add to design",
      description:
        "Button that adds the background to the design as an image filling the page.",
    }),
    remix: intl.formatMessage({
      defaultMessage: "Remix",
      description:
        "Button that makes a random variation of the current background.",
    }),
    undo: intl.formatMessage({
      defaultMessage: "Undo",
      description: "Button that goes back to the previous background.",
    }),
    presets: intl.formatMessage({
      defaultMessage: "Presets",
      description: "Tab with the list of background presets.",
    }),
    colors: intl.formatMessage({
      defaultMessage: "Colors",
      description: "Tab with color looks for the current background.",
    }),
    search: intl.formatMessage({
      defaultMessage: "Search: blue, glass, sunset…",
      description: "Placeholder of the preset search field.",
    }),
    more: intl.formatMessage({
      defaultMessage: "Show more",
      description: "Button that shows more presets.",
    }),
    original: intl.formatMessage({
      defaultMessage: "Original colors",
      description:
        "Button that removes the color look and restores the preset's colors.",
    }),
    none: intl.formatMessage({
      defaultMessage: "No presets match your search.",
      description: "Shown when the preset search finds nothing.",
    }),
    studio: intl.formatMessage({
      defaultMessage: "Open in Hueloop Studio",
      description:
        "Button that opens the current background in the Hueloop website's editor.",
    }),
    link: intl.formatMessage({
      defaultMessage: "Link Hueloop account",
      description:
        "Button that links the user's Hueloop account (for Hueloop Pro).",
    }),
    unlink: intl.formatMessage({
      defaultMessage: "Unlink",
      description: "Button that unlinks the Hueloop account.",
    }),
    getPro: intl.formatMessage({
      defaultMessage: "Get Hueloop Pro",
      description: "Button that opens the Hueloop Pro page on the website.",
    }),
    pro: intl.formatMessage({
      defaultMessage: "Pro",
      description:
        "Short badge on Pro presets and on a Pro account. Keep it short.",
    }),
    noGl: intl.formatMessage({
      defaultMessage:
        "This browser can’t draw Hueloop backgrounds because WebGL 2 is turned off.",
      description: "Error shown when the browser can't draw backgrounds.",
    }),
    noBackground: intl.formatMessage({
      defaultMessage:
        "This kind of design has no page background. Use Add to design instead.",
      description:
        "Tooltip on the page background button when the design doesn't support it.",
    }),
  };

  const usageText = (() => {
    if (pro) {
      return intl.formatMessage({
        defaultMessage: "Hueloop Pro: unlimited backgrounds, no watermark.",
        description: "Shown under the buttons for Pro users.",
      });
    }
    if (!me) return null;
    const { day, dayLimit, month, monthLimit } = me.usage;
    return intl.formatMessage(
      {
        defaultMessage:
          "{left, plural, one {# free background} other {# free backgrounds}} left today ({monthLeft} this month).",
        description:
          "How many free backgrounds the user can still add today and this month.",
      },
      {
        left: Math.max(0, Math.min(dayLimit - day, monthLimit - month)),
        monthLeft: Math.max(0, monthLimit - month),
      },
    );
  })();
  const watermarkText =
    !pro && needsWatermark(design.state)
      ? intl.formatMessage({
          defaultMessage:
            "This is a Pro preset: free backgrounds carry a small Hueloop mark.",
          description:
            "Shown when the selected preset is a Pro preset and the user is on the free plan.",
        })
      : null;

  return (
    <div className={styles.scrollContainer}>
      <Rows spacing="2u">
        {drawable ? (
          <Preview state={design.state} aspect={shape.width / shape.height} />
        ) : (
          <Alert tone="critical">{t.noGl}</Alert>
        )}
        <Columns spacing="1u" alignY="center">
          <Column>
            <Rows spacing="0">
              <Text size="small" variant="bold" lineClamp={1}>
                {design.state.name || BRAND}
              </Text>
              {isProPreset(design.state.preset) && (
                <Box paddingTop="0.5u">
                  <Badge tone="assist" text={t.pro} />
                </Box>
              )}
            </Rows>
          </Column>
          <Column width="content">
            <Button
              variant="secondary"
              size="small"
              icon={ReloadIcon}
              onClick={() => choose(remix(design.state))}
            >
              {t.remix}
            </Button>
          </Column>
          <Column width="content">
            <Button
              variant="tertiary"
              size="small"
              icon={UndoIcon}
              ariaLabel={t.undo}
              tooltipLabel={t.undo}
              disabled={!past.current.length}
              onClick={undo}
            />
          </Column>
        </Columns>
        <Rows spacing="1u">
          <Button
            variant="primary"
            icon={BackgroundIcon}
            loading={busy === "background"}
            disabled={
              !drawable || !canBackground || (!!busy && busy !== "background")
            }
            tooltipLabel={canBackground ? undefined : t.noBackground}
            onClick={() => place("background")}
            stretch
          >
            {t.background}
          </Button>
          <Button
            variant="secondary"
            icon={ImageIcon}
            loading={busy === "add"}
            disabled={!drawable || !addElement || (!!busy && busy !== "add")}
            onClick={() => place("add")}
            stretch
          >
            {t.add}
          </Button>
        </Rows>
        {notice && (
          <Alert tone={notice.tone} onDismiss={() => setNotice(null)}>
            <Rows spacing="1u">
              <Text size="small">{notice.text}</Text>
              {notice.limit && canPay && (
                <Button variant="primary" onClick={getPro}>
                  {t.getPro}
                </Button>
              )}
              {notice.limit && !me?.account && (
                <Button
                  variant="secondary"
                  size="small"
                  onClick={link}
                  loading={linking}
                >
                  {t.link}
                </Button>
              )}
            </Rows>
          </Alert>
        )}
        {offline && !notice && (
          <Alert tone="warn">
            {intl.formatMessage({
              defaultMessage:
                "Hueloop couldn’t be reached. Your free backgrounds will show once it’s back.",
              description:
                "Shown when the app can't reach the Hueloop server on start.",
            })}
          </Alert>
        )}
        {(usageText || watermarkText) && (
          <Text size="small" tone="tertiary">
            {[usageText, watermarkText].filter(Boolean).join(" ")}
          </Text>
        )}

        <Tabs defaultActiveId="presets">
          <Rows spacing="2u">
            <TabList>
              <Tab id="presets">{t.presets}</Tab>
              <Tab id="colors">{t.colors}</Tab>
            </TabList>
            <TabPanels>
              <TabPanel id="presets">
                <Rows spacing="1.5u">
                  <TextInput
                    type="search"
                    value={query}
                    onChange={setQuery}
                    placeholder={t.search}
                    start={<SearchIcon />}
                  />
                  {!query.trim() && (
                    <div className={styles.pills}>
                      {CATEGORIES.map((c) => (
                        <Pill
                          key={c.id}
                          text={c.label}
                          role="switch"
                          size="small"
                          selected={category === c.id}
                          onClick={() => setCategory(c.id)}
                        />
                      ))}
                    </div>
                  )}
                  {list.length ? (
                    <Grid columns={2} spacing="1u">
                      {list.slice(0, shown).map((p) => (
                        <PresetCard
                          key={p.id}
                          preset={p}
                          selected={design.state.preset === p.id}
                          ariaLabel={intl.formatMessage(
                            {
                              defaultMessage: "Pick {name}",
                              description:
                                "Accessible label of a preset card; clicking it shows the preset in the preview. {name} is the preset's name.",
                            },
                            { name: p.name },
                          )}
                          proLabel={t.pro}
                          onPick={() => choose(presetState(p))}
                          onDragStart={drawable ? onDragStart : undefined}
                        />
                      ))}
                    </Grid>
                  ) : (
                    <Text size="small" tone="tertiary">
                      {t.none}
                    </Text>
                  )}
                  {list.length > shown && (
                    <Button
                      variant="secondary"
                      onClick={() => setShown((n) => n + PAGE_STEP)}
                      stretch
                    >
                      {t.more}
                    </Button>
                  )}
                </Rows>
              </TabPanel>
              <TabPanel id="colors">
                <Rows spacing="2u">
                  <Text size="small" tone="tertiary">
                    {intl.formatMessage(
                      {
                        defaultMessage:
                          "Give {name} another color look. The design stays the same.",
                        description:
                          "Hint at the top of the color looks tab. {name} is the background's name.",
                      },
                      { name: design.base.name || BRAND },
                    )}
                  </Text>
                  <Button
                    variant="secondary"
                    size="small"
                    onClick={() => choose(copy(design.base), true)}
                  >
                    {t.original}
                  </Button>
                  {PALETTE_GROUPS.map((g) => (
                    <Rows spacing="1u" key={g.id}>
                      <Title size="xsmall">{g.label}</Title>
                      <div className={styles.swatches}>
                        {PALETTES.filter((p: Palette) => p.group === g.id).map(
                          (p: Palette) => (
                            <Swatch
                              key={p.id}
                              fill={p.colors as [string, ...string[]]}
                              tooltipLabel={p.name}
                              active={
                                design.state.name ===
                                `${design.base.name || BRAND} · ${p.name}`
                              }
                              onClick={() =>
                                choose(withPalette(design.base, p), true)
                              }
                            />
                          ),
                        )}
                      </div>
                    </Rows>
                  ))}
                </Rows>
              </TabPanel>
            </TabPanels>
          </Rows>
        </Tabs>

        <Box paddingTop="1u">
          <Rows spacing="1u">
            <Title size="xsmall">
              {intl.formatMessage({
                defaultMessage: "Hueloop account",
                description: "Heading of the account section.",
              })}
            </Title>
            {me?.account ? (
              <Columns spacing="1u" alignY="center">
                <Column>
                  <Text size="small" lineClamp={1}>
                    {me.account.email}
                  </Text>
                </Column>
                {me.account.pro && (
                  <Column width="content">
                    <Badge tone="positive" text={t.pro} />
                  </Column>
                )}
                <Column width="content">
                  <Button variant="tertiary" size="small" onClick={unlink}>
                    {t.unlink}
                  </Button>
                </Column>
              </Columns>
            ) : (
              <>
                <Text size="small" tone="tertiary">
                  {intl.formatMessage({
                    defaultMessage:
                      "Have Hueloop Pro? Link your account for unlimited backgrounds without the watermark.",
                    description: "Explains why to link a Hueloop account.",
                  })}
                </Text>
                <Button
                  variant="secondary"
                  onClick={link}
                  loading={linking}
                  stretch
                >
                  {t.link}
                </Button>
              </>
            )}
            {!pro && canPay && (
              <Button variant="tertiary" onClick={getPro} stretch>
                {t.getPro}
              </Button>
            )}
            <Button
              variant="tertiary"
              icon={OpenInNewIcon}
              iconPosition="end"
              onClick={async () => openSite(await studioUrl(design.state))}
              stretch
            >
              {t.studio}
            </Button>
          </Rows>
        </Box>
      </Rows>
    </div>
  );
};

/** The live preview, at the page's shape. */
function Preview({ state, aspect }: { state: State; aspect: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const preview = useRef<ReturnType<typeof startPreview> | null>(null);
  const current = useRef(state);
  current.current = state;
  const shape = Math.max(0.3, Math.min(4, aspect || 16 / 9));
  useEffect(() => {
    if (!canvas.current) return;
    try {
      preview.current = startPreview(canvas.current);
    } catch {
      preview.current = null;
    }
    return () => preview.current?.stop();
  }, []);
  useEffect(() => {
    preview.current?.set(state);
  }, [state]);
  useEffect(() => {
    const el = box.current;
    const c = canvas.current;
    if (!el || !c) return;
    const fit = () => {
      const maxW = el.parentElement?.clientWidth || 300;
      let w = maxW;
      let h = w / shape;
      if (h > 220) {
        h = 220;
        w = h * shape;
      }
      el.style.width = `${Math.round(w)}px`;
      el.style.height = `${Math.round(h)}px`;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      c.width = Math.max(2, Math.round(w * dpr));
      c.height = Math.max(2, Math.round(h * dpr));
      preview.current?.set(current.current);
    };
    fit();
    const ro = new ResizeObserver(fit);
    if (el.parentElement) ro.observe(el.parentElement);
    return () => ro.disconnect();
  }, [shape]);
  return (
    <div className={styles.previewRow}>
      <div className={styles.preview} ref={box}>
        <canvas ref={canvas} className={styles.previewCanvas} />
      </div>
    </div>
  );
}

function PresetCard({
  preset,
  selected,
  ariaLabel,
  proLabel,
  onPick,
  onDragStart,
}: {
  preset: Preset;
  selected: boolean;
  ariaLabel: string;
  proLabel: string;
  onPick: () => void;
  onDragStart?: (
    p: Preset,
    preview: string,
  ) => (e: React.DragEvent<HTMLElement>) => void;
}) {
  const ready = thumbUrl(preset);
  const [drawn, setDrawn] = useState("");
  useEffect(() => {
    let live = true;
    if (!ready) drawnThumb(preset).then((u) => live && setDrawn(u));
    return () => {
      live = false;
    };
  }, [preset, ready]);
  const url = ready || drawn;
  return (
    <Rows spacing="0.5u">
      <ImageCard
        thumbnailUrl={url || BLANK}
        alt={preset.name}
        ariaLabel={ariaLabel}
        borderRadius="standard"
        thumbnailAspectRatio={1.5}
        loading={!url}
        selectable
        selected={selected}
        onClick={onPick}
        onDragStart={url && onDragStart ? onDragStart(preset, url) : undefined}
        bottomEnd={
          isProPreset(preset.id) ? (
            <Badge tone="contrast" text={proLabel} />
          ) : undefined
        }
        bottomEndVisibility="always"
      />
      <Text size="xsmall" tone="secondary" lineClamp={1}>
        {preset.name}
      </Text>
    </Rows>
  );
}
