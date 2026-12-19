import React from "react";
import { useTheme } from "../contexts/theme";

const REPO = "https://github.com/seanfinchg/whenabouts.seanfinch.com";
const build = __BUILD_INFO__;
const shortSha = build.commit?.slice(0, 7);
const link = "text-indigo-500 hover:text-indigo-600";

const Footer: React.FC = () => {
  const { theme } = useTheme();

  const openLinkInNewTab = (url: string) => {
    window.open(url, "_blank");
  };

  const getLinkElement = (url: string, text: string) => (
    <span
      className="font-medium text-indigo-500 hover:text-indigo-600"
      onClick={() => {
        openLinkInNewTab(url);
      }}
    >
      {text}
    </span>
  );

  return (
    <footer
      className={`relative bottom-0 py-4 w-full text-center ${theme === "light" ? "bg-light-mode text-dark-mode" : "bg-dark-mode text-light-mode"}`}
    >
      <p>{getLinkElement("https://seanfinch.com", "seanfinch.com")}</p>
      {/* Which commit and branch are live: "v2026.12.3 · a1b2c3d · prod · Source". */}
      <p className="mt-1 text-xs opacity-70" title={`Built ${build.builtAt}`}>
        {build.version && <>v{build.version} · </>}
        {shortSha && (
          <>
            <a
              href={`${REPO}/commit/${build.commit}`}
              className={link}
              title={`Built from ${build.label} at ${build.commit}`}
            >
              {shortSha}
            </a>
            {" · "}
          </>
        )}
        <>{build.label} · </>
        <a href={REPO} className={link}>
          Source
        </a>
      </p>
    </footer>
  );
};

export default Footer;
