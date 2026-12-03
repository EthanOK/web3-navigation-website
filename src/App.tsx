import React, { useState, useRef, useEffect } from "react";
import { categoriesDatas, type Category } from "./categories/categories";
import { CRYPTO_IDS } from "./constants/crypto";
import HeaderLocaleMenu from "./components/HeaderLocaleMenu";
import { getCategoryTitleKey, useI18n } from "./i18n";

interface Ticker {
  symbol: string;
  name: string;
  price: number;
  change: number;
}

let cryptoInitialFetchDone = false;

function getToolDisplayUrl(link: string): string {
  try {
    return new URL(link).hostname.replace(/^www\./, "");
  } catch {
    return link.replace(/^https?:\/\//, "").split("/")[0];
  }
}

function App() {
  const { t, tTool } = useI18n();
  const [categories] = useState(categoriesDatas);
  const [activeCategory, setActiveCategory] = useState(categories[0].id);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    try {
      const saved = localStorage.getItem("theme");
      return saved === "light" || saved === "dark" ? saved : "dark";
    } catch {
      return "dark";
    }
  });
  const [tickers, setTickers] = useState<Ticker[]>([]);
  const mainContentRef = useRef<HTMLDivElement>(null);
  const tickerRowA = tickers.filter((_, idx) => idx % 2 === 0);
  const tickerRowB = tickers.filter((_, idx) => idx % 2 === 1);
  const marqueeRepeat = 6;
  const tickerRowARepeated = Array.from(
    { length: marqueeRepeat },
    () => tickerRowA
  ).flat();
  const tickerRowBRepeated = Array.from(
    { length: marqueeRepeat },
    () => tickerRowB
  ).flat();

  useEffect(() => {
    const fetchPrices = async () => {
      try {
        const ids = CRYPTO_IDS.map((c) => c.id).join(",");
        const res = await fetch(
          `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`
        );
        const data = await res.json();
        setTickers(
          CRYPTO_IDS.map(({ id, symbol, name }) => ({
            symbol,
            name,
            price: data[id]?.usd ?? 0,
            change: data[id]?.usd_24h_change ?? 0
          }))
        );
      } catch {
        setTickers(
          CRYPTO_IDS.map(({ symbol, name }) => ({
            symbol,
            name,
            price: 0,
            change: 0
          }))
        );
      }
    };
    if (!cryptoInitialFetchDone) {
      cryptoInitialFetchDone = true;
      fetchPrices();
    }
    const interval = setInterval(fetchPrices, 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const handleCategoryClick = (category: Category) => {
    setActiveCategory(category.id);
    setSidebarOpen(false);

    const element = document.getElementById(category.id);
    if (element) {
      requestAnimationFrame(() => {
        element.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  };

  const toggleSidebar = () => {
    setSidebarOpen((open) => !open);
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  useEffect(() => {
    document.body.dataset.theme = theme;
    try {
      localStorage.setItem("theme", theme);
    } catch {}
  }, [theme]);

  useEffect(() => {
    const handleScroll = () => {
      if (!mainContentRef.current) return;

      const scrollPosition = mainContentRef.current.scrollTop;
      let currentActiveCategory = categories[0].id;

      for (const category of categories) {
        const element = document.getElementById(category.id);
        if (
          element &&
          element.offsetTop <=
            scrollPosition + mainContentRef.current.offsetHeight / 2
        ) {
          currentActiveCategory = category.id;
        }
      }

      setActiveCategory(currentActiveCategory);
    };

    if (mainContentRef.current) {
      mainContentRef.current.addEventListener("scroll", handleScroll);
    }

    return () => {
      if (mainContentRef.current) {
        mainContentRef.current.removeEventListener("scroll", handleScroll);
      }
    };
  }, [categories]);

  const toolCount = categories.reduce((acc, c) => acc + c.tools.length, 0);

  const getLocalizedCategoryTitle = (category: Category) => {
    const key = getCategoryTitleKey(category.id);
    const translated = t(key);
    return translated === key ? category.title : translated;
  };

  return (
    <div className="app-root">
      <div className="app-backdrop" />

      <div className="app-layout">
        <button
          className="menu-icon"
          onClick={toggleSidebar}
          aria-label={t("nav.toggle")}
        >
          <span>☰</span>
        </button>

        {sidebarOpen && (
          <div
            className="sidebar-overlay"
            onClick={toggleSidebar}
            aria-hidden
          />
        )}

        <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
          <div className="sidebar-header">
            <img
              src="/logo.png"
              alt={t("sidebar.titleMain")}
              className="brand-logo"
            />
            <div className="sidebar-title">
              <span className="sidebar-title-main">
                {t("sidebar.titleMain")}
              </span>
              <span className="sidebar-title-sub">{t("sidebar.titleSub")}</span>
            </div>
          </div>

          <div className="sidebar-divider" />

          <div className="sidebar-caption">{t("sidebar.categories")}</div>

          <ul className="category-list">
            {categories.map((category) => (
              <li key={category.id}>
                <button
                  type="button"
                  className={`category-item ${
                    activeCategory === category.id ? "active" : ""
                  }`}
                  onClick={() => handleCategoryClick(category)}
                >
                  {getLocalizedCategoryTitle(category)}
                </button>
              </li>
            ))}
          </ul>

          <div className="sidebar-footer">
            <span className="sidebar-pill">
              {t("sidebar.toolsPill", { count: String(toolCount) })}
            </span>
            <span>{t("sidebar.footer")}</span>
          </div>
        </aside>

        <div className="content-wrapper">
          <header className="app-header">
            <div className="app-header-main">
              <h1 className="app-title">{t("app.title")}</h1>
              <p className="app-subtitle">{t("app.subtitle")}</p>
            </div>

            <div className="crypto-tickers-marquee">
              <div className="crypto-tickers-row">
                <div className="crypto-tickers-track crypto-tickers-track--a">
                  {tickerRowARepeated.map((ticker, i) => (
                    <div
                      key={`${ticker.symbol}-a-${i}`}
                      className="crypto-ticker"
                    >
                      <span className="crypto-ticker-symbol">
                        {ticker.symbol}
                      </span>
                      <span className="crypto-ticker-price">
                        {ticker.price
                          ? `$${ticker.price >= 1 ? ticker.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ticker.price.toFixed(4)}`
                          : "—"}
                      </span>
                      <span
                        className={`crypto-ticker-change ${ticker.change >= 0 ? "up" : "down"}`}
                      >
                        {ticker.price
                          ? `${ticker.change >= 0 ? "+" : ""}${ticker.change?.toFixed(2)}%`
                          : ""}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="crypto-tickers-row">
                <div className="crypto-tickers-track crypto-tickers-track--b">
                  {tickerRowBRepeated.map((ticker, i) => (
                    <div
                      key={`${ticker.symbol}-b-${i}`}
                      className="crypto-ticker"
                    >
                      <span className="crypto-ticker-symbol">
                        {ticker.symbol}
                      </span>
                      <span className="crypto-ticker-price">
                        {ticker.price
                          ? `$${ticker.price >= 1 ? ticker.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ticker.price.toFixed(4)}`
                          : "—"}
                      </span>
                      <span
                        className={`crypto-ticker-change ${ticker.change >= 0 ? "up" : "down"}`}
                      >
                        {ticker.price
                          ? `${ticker.change >= 0 ? "+" : ""}${ticker.change?.toFixed(2)}%`
                          : ""}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="app-header-meta">
              <HeaderLocaleMenu />
              <button
                type="button"
                className="theme-toggle"
                onClick={toggleTheme}
                aria-label={
                  theme === "dark"
                    ? t("theme.switchToLight")
                    : t("theme.switchToDark")
                }
              >
                <span className="theme-toggle-icon" aria-hidden>
                  {theme === "dark" ? (
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                    >
                      <circle cx="12" cy="12" r="3.5" />
                      <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
                    </svg>
                  ) : (
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                    </svg>
                  )}
                </span>
              </button>
            </div>
          </header>

          <main className="main-content" ref={mainContentRef}>
            <div className="main-content-inner">
              {categories.map((category, sectionIndex) => (
                <section
                  key={category.id}
                  id={category.id}
                  style={{ "--section-i": sectionIndex } as React.CSSProperties}
                >
                  <div className="category-section-header">
                    <h2 className="category-title">
                      {getLocalizedCategoryTitle(category)}
                    </h2>
                    <span className="category-count">
                      {category.tools.length}{" "}
                      {category.tools.length > 1
                        ? t("links.other")
                        : t("links.one")}
                    </span>
                  </div>

                  <div className="tool-grid">
                    {category.tools.map((tool, toolIndex) => (
                      <article
                        key={tool.name}
                        className="tool-item"
                        style={{ "--item-i": toolIndex } as React.CSSProperties}
                      >
                        <a
                          className="tool-link"
                          href={tool.link}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <div className="tool-icon">
                            {tool.icon && (
                              <img
                                src={tool.icon}
                                alt={tool.name}
                                referrerPolicy="no-referrer"
                              />
                            )}
                          </div>
                          <div className="tool-meta">
                            <h3 className="tool-title">{tool.name}</h3>
                            <span className="tool-url">
                              {getToolDisplayUrl(tool.link)}
                            </span>
                          </div>
                        </a>
                        {tool.description && (
                          <p className="tool-description">
                            {tTool(category.id, tool.name, tool.description)}
                          </p>
                        )}
                      </article>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}

export default App;
