import clsx from "clsx";
import { useCallback, useMemo, useState, type ComponentType, type CSSProperties } from "react";
import { Box, type SxProps, type Theme } from "@mui/material";
import "./rds-comp-code-snippet.scss";
import OpenInFullOutlinedIcon from "@mui/icons-material/OpenInFullOutlined";
import CodeOffIcon from '@mui/icons-material/CodeOff';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import RdsButton from "../../raaghu-elements/rds-button/rds-button";
// @ts-expect-error no declaration file for react-syntax-highlighter subpath
import SyntaxHighlighter from 'react-syntax-highlighter/dist/esm/default-highlight';
// @ts-expect-error no declaration file for react-syntax-highlighter styles subpath
import { atomOneLight } from 'react-syntax-highlighter/dist/esm/styles/hljs';
import RdsButtonDropdown from "../../raaghu-elements/rds-button-dropdown/rds-button-dropdown";
import { useRaaghuTheme } from "../../raaghu-react-themes/src/provider/RaaghuThemeProvider";
type HighlighterStyle = Record<string, Record<string, string> | string>;

const atomOneLightBase = atomOneLight as HighlighterStyle;
const atomOneLightHljs = typeof atomOneLightBase.hljs === 'object' ? atomOneLightBase.hljs : {};

const atomOneLightStyle: HighlighterStyle = {
  ...atomOneLightBase,
  hljs: {
    ...atomOneLightHljs,
    background: 'transparent',
  },
};

const darkStyle: HighlighterStyle = {
  ...atomOneLightStyle,
  hljs: {
    ...atomOneLightHljs,
    background: 'transparent',
    color: 'var(--rds-code-color)',
  },
};

const Highlighter = SyntaxHighlighter as unknown as ComponentType<{
  language: string;
  style: HighlighterStyle;
  showLineNumbers?: boolean;
  wrapLongLines?: boolean;
  PreTag?: string;
  className?: string;
  children: string;
}>;

const LANGUAGE_OPTIONS = [
  { id: 'html', label: 'Html' },
  { id: 'css', label: 'CSS' },
  { id: 'javascript', label: 'JavaScript' },
  { id: 'typescript', label: 'TypeScript' },
  { id: 'json', label: 'JSON' },
];

const COPIED_ICON = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M9 16.17L4.83 12L3.41 13.41L9 19L21 7L19.59 5.59L9 16.17Z" fill="currentColor" />
  </svg>
);

const COPY_ICON = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M16 1H4C2.9 1 2 1.9 2 3V17H4V3H16V1ZM19 5H8C6.9 5 6 5.9 6 7V21C6 22.1 6.9 23 8 23H19C20.1 23 21 22.1 21 21V7C21 5.9 20.1 5 19 5ZM19 21H8V7H19V21Z" fill="currentColor" />
  </svg>
);

export interface RdsCompCodeSnippetProps {
  code?: string;
  language?: string | boolean;
  codeLines?: boolean;
  /**
   * Color scheme of the snippet. An explicit value always wins over the app/system mode;
   * omit it to follow the app (`RaaghuThemeProvider`, including `system`).
   */
  theme?: "light" | "dark";
  type?: "singleLine" | "multiLine";
  maxHeight?: string;
  className?: string;
  /** MUI system styles applied to the code snippet root. */
  sx?: SxProps<Theme>;
  sampleCodeSnippets?: Record<string, string>;
}

const RdsCompCodeSnippet = ({
  code,
  language = "html",
  codeLines = false,
  theme: themeProp,
  type = "multiLine",
  maxHeight,
  className = "",
  sx,
  sampleCodeSnippets,
}: RdsCompCodeSnippetProps) => {
  const { isDark } = useRaaghuTheme();
  const theme = themeProp ?? (isDark ? "dark" : "light");
  const [copied, setCopied] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState<string>(
    typeof language === 'string' ? language : 'html'
  );
  const [languageProp, setLanguageProp] = useState(language);
  if (language !== languageProp) {
    setLanguageProp(language);
    if (typeof language === 'string') setSelectedLanguage(language);
  }

  const currentCode = useMemo((): string => {
    if (code) return code;
    if (!sampleCodeSnippets) return '';
    return sampleCodeSnippets[selectedLanguage as keyof typeof sampleCodeSnippets] || sampleCodeSnippets.html || '';
  }, [code, sampleCodeSnippets, selectedLanguage]);

  const handleLanguageChange = useCallback((val: string[] | string) => {
    const next = Array.isArray(val) ? val[0] : val;
    if (next) setSelectedLanguage(next as string);
  }, []);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(currentCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }, [currentCode]);

  const showLanguage = !!language;
  const languageLabel = typeof language === 'string' ? language : 'html';
  const highlighterStyle = theme === 'dark' ? darkStyle : atomOneLightStyle;

  return (
    <Box className={clsx("rds-comp-code-snippet", `rds-comp-code-snippet--${theme}`, `rds-comp-code-snippet--${type}`, className)} sx={sx}>
      <div className="rds-comp-code-snippet__container">
        {type === "singleLine" ? (
          <div className="rds-comp-code-snippet__toolbar rds-comp-code-snippet__toolbar--single-line">
              <span className="rds-comp-code-snippet__single-line-code">
              <Highlighter
                language={selectedLanguage}
                style={highlighterStyle}
                showLineNumbers={false}
                wrapLongLines={false}
                PreTag="span"
                className="rds-comp-code-snippet__inline-highlighter"
              >
                {currentCode.length > 100 ? currentCode.slice(0, 100) + '...' : currentCode}
              </Highlighter>
            </span>
            <div className="rds-comp-code-snippet__actions">             
              <RdsButton
                className={clsx("rds-comp-code-snippet__copy-button", copied && "rds-comp-code-snippet__copy-button--copied")}
                onClick={handleCopy}
                aria-label="Copy code"
                size="small"
                variant="outlined"
                showLeftIcon={true}
                textCase="unset"
                changeLeftIcon={copied ? COPIED_ICON : COPY_ICON}
              >
                {copied ? "Copied!" : "Copy Code"}
              </RdsButton>
              <OpenInFullOutlinedIcon className="rds-comp-code-snippet__expand-icon" />
            </div>
          </div>
        ) : (
          <>
            <div className="rds-comp-code-snippet__wrapper">
              <div className="rds-comp-code-snippet__toolbar">
                {showLanguage && (
                  <div className="rds-comp-code-snippet__language-dropdown">
                    <RdsButtonDropdown
                      options={LANGUAGE_OPTIONS}
                      showSearch={false}
                      startIcon={<CodeOffIcon style={{ fontSize: 'var(--rds-font-size-md)' }} />}
                      endIcon={<KeyboardArrowDownIcon style={{ fontSize: 'var(--rds-font-size-lg)' }} />}
                      onChange={handleLanguageChange}
                      showUserAvatar={false}
                      showRadio={false}
                      menuClassName={`rds-comp-code-snippet__language-menu rds-comp-code-snippet__language-menu--${theme}`}
                      size="small"
                    >
                      {selectedLanguage || (languageLabel as string)}
                    </RdsButtonDropdown>
                  </div>
                )}
                <RdsButton
                  className={clsx("rds-comp-code-snippet__copy-button", copied && "rds-comp-code-snippet__copy-button--copied")}
                  onClick={handleCopy}
                  aria-label="Copy code"
                  size="small"
                  variant="outlined"
                  showLeftIcon={true}
                  textCase="unset"
                  changeLeftIcon={copied ? COPIED_ICON : COPY_ICON}
                >
                  {copied ? "Copied!" : "Copy Code"}
                </RdsButton>
                <OpenInFullOutlinedIcon className="rds-comp-code-snippet__expand-icon" />
              </div>
              <div 
                className={clsx("rds-comp-code-snippet__content", maxHeight && "rds-comp-code-snippet__content--with-max")} 
                style={maxHeight ? ({ "--rds-code-max-height": maxHeight } as CSSProperties) : undefined}
              >
                <div className="rds-comp-code-snippet__syntax">
                    <Highlighter
                      language={selectedLanguage}
                      style={highlighterStyle}
                      showLineNumbers={codeLines}
                      className="rds-comp-code-snippet__highlighter"
                    >
                      {currentCode}
                    </Highlighter>
                  </div>
              </div>
            </div>
            <div className="rds-comp-code-snippet__footer">
              <div className="rds-comp-code-snippet__show-more">
                <RdsButton color="primary" changeLeftIcon='add' showLeftIcon layout="icon+text" size="small" variant="transparent">Show More</RdsButton>
              </div>
            </div>
          </>
        )}
      </div>
    </Box>
  );
};
RdsCompCodeSnippet.displayName = 'RdsCompCodeSnippet';
export default RdsCompCodeSnippet;
