import React from "react";
import { useTheme } from "../contexts/theme";

const REPO = "https://github.com/seanfinchg/whenabouts.seanfinch.com";
const build = __BUILD_INFO__;
const shortSha = build.commit?.slice(0, 7);

const Footer: React.FC = () => {
  const { theme } = useTheme();
  // indigo-700 on white and indigo-300 on #242424 both clear WCAG AA (4.5:1) for small text.
  // The build line is muted with a gray, not opacity, so its links keep their contrast.
  const muted = theme === "light" ? "text-gray-600" : "text-gray-400";
  const link =
    theme === "light"
      ? "text-indigo-700 hover:text-indigo-900"
      : "text-indigo-300 hover:text-indigo-100";

  const getLinkElement = (url: string, text: string) => (
    <a href={url} target="_blank" rel="noopener noreferrer" className={`font-medium ${link}`}>
      {text}
    </a>
  );

  return (
    <footer
      className={`relative bottom-0 py-4 w-full text-center ${theme === "light" ? "bg-light-mode text-dark-mode" : "bg-dark-mode text-light-mode"}`}
    >
      <p>{getLinkElement("https://seanfinch.com", "seanfinch.com")}</p>
      {/* Which commit and branch are live: "v2026.12.3 · a1b2c3d · prod · Source". */}
      <p className={`mt-1 text-xs ${muted}`} title={`Built ${build.builtAt}`}>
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
