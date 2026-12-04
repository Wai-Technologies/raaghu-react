import { pie3dTokens } from './pie3d-tokens';

export { pie3dTokens };

/**
 * Design Tokens for Raaghu Design System
 * These tokens define the foundation of the design system
 */

export const colorTokens = {
  primary: {
    50: '#e3f2fd',
    100: '#bbdefb',
    200: '#3C98FF',
    250: '#66B2FF',
    300: '#64b5f6',
    400: '#42a5f5',
    500: '#2196f3',
    600: '#1e88e5',
    700: '#3C98FF',
    750: '#2E7CE0',
    800: '#1565c0',
    900: '#0d47a1',
  },
  
  secondary: {
    50: '#fce4ec',
    100: '#f8bbd9',
    /** Light tint of the blue `700`; the semantic `secondary.light`. */
    150: '#C8CCFA',
    200: '#2534E9',
    250: '#4666FF',
    300: '#f06292',
    400: '#ec407a',
    500: '#e91e63',
    600: '#d81b60',
    700: '#2534E9',
    750: '#1827BB',
    800: '#ad1457',
    900: '#880e4f',
  },
  
  success: {
    50: '#e8f5e8',
    100: '#c8e6c8',
    200: '#1F7630',
    250: '#31B64A',
    300: '#81c784',
    400: '#66bb6a',
    500: '#4caf50',
    600: '#43a047',
    700: '#1F7630',
    750: '#1D5E2A',
    800: '#2e7d32',
    900: '#1b5e20',
  },
  
  warning: {
    50: '#fffde7',
    100: '#fff9c4',
    200: '#C2510C',
    250: '#F98816',
    300: '#fff176',
    400: '#ffee58',
    500: '#ffeb3b',
    600: '#fdd835',
    700: '#C2510C',
    750: '#9A4012',
    800: '#f9a825',
    900: '#f57f17',
  },
  
  error: {
    50: '#ffebee',
    100: '#ffcdd2',
    200: '#BD0D1D',
    250: '#FF544F',
    300: '#e57373',
    400: '#ef5350',
    500: '#f44336',
    600: '#e53935',
    700: '#BD0D1D',
    750: '#930011',
    800: '#c62828',
    900: '#b71c1c',
  },
  
  neutral: {
    0: '#ffffff',
    50: '#fafafa',
    100: '#f5f5f5',
    200: '#eeeeee',
    250: '#969696',
    300: '#e0e0e0',
    400: '#bdbdbd',
    500: '#9e9e9e',
    600: '#757575',
    700: '#646464',
    750: '#4C4C4C',
    800: '#424242',
    900: '#212121',
    1000: '#000000',
  },

  tertiary: {
    10: '#FEF3FF',
    50: '#F9CCFF',
    100: '#F8A4FF',
    200: '#F56EFF',
    300: '#EB37FE',
    400: '#B30FBC',
    500: '#DA25E9',
    600: '#940F99',
    700: '#7B127D',
    800: '#530054',
    900: '#29002A',
  },

  info: {
    10: '#E3F2FD',
    50: '#BBDEFB',
    100: '#90CAF9',
    200: '#64B5F6',
    300: '#42A5F5',
    400: '#2196F3',
    500: '#1E88E5',
    600: '#1976D2',
    700: '#1565C0',
    800: '#0D47A1',
    900: '#0B3D91',
    /** Accent cyan used by color-picker swatches / charts */
    variant: '#00E5FF',
  },

  /** Fixed accent pairs used by color-palette / utility UI (not full 50–900 scales). */
  accent: {
    cyan:   { light: '#80DEEA', dark: '#00838F' },
    indigo: { light: '#9FA8DA', dark: '#1A237E' },
    lime:   { light: '#E6EE9C', dark: '#827717' },
    pink:   { light: '#F48FB1', dark: '#880E4F' },
    teal:   { light: '#80CBC4', dark: '#004D40' },
  },
};

/** Extended breakpoints for responsive SCSS (injected as --rds-breakpoint-*). */
export const extendedBreakpointTokens = {
  xs: '320px',
  sm: '600px',
  md: '900px',
  lg: '1200px',
  xl: '1536px',
  'mobile-sm': '320px',
  'mobile-md': '375px',
  'mobile-lg': '414px',
  'tablet-sm': '768px',
  'tablet-md': '834px',
  'tablet-lg': '1024px',
  '280': '280px',
  '340': '340px',
  '360': '360px',
  '375': '375px',
  '380': '380px',
  '400': '400px',
  '420': '420px',
  '430': '430px',
  '480': '480px',
  '514': '514px',
  '568': '568px',
  '576': '576px',
  '600': '600px',
  '640': '640px',
  '650': '650px',
  '700': '700px',
  '767': '767px',
  '769': '769px',
  '800': '800px',
  '833': '833px',
  '834': '834px',
  '835': '835px',
  '840': '840px',
  '896': '896px',
  '900': '900px',
  '991': '991px',
  '992': '992px',
  '1023': '1023px',
  '1025': '1025px',
  '1112': '1112px',
  '1280': '1280px',
  '1600': '1600px',
} as const;

export const typographyTokens = {
  fontFamily: {
    primary: '"Poppins", sans-serif',
    secondary: '"Poppins", sans-serif',
    monospace: '"Poppins", sans-serif',
  },
  
  fontSize: {
    '3xs': '0.5625rem',
    '2xs': '0.6875rem',
    xs: '0.75rem',
    sm: '0.875rem',
    base: '1rem',
    lg: '1.125rem',
    xl: '1.25rem',
    '2xl': '1.5rem',
    '3xl': '1.875rem',
    '4xl': '2.25rem',
    '5xl': '3rem',
    '6xl': '3.75rem',
    '7xl': '4.5rem',
    'display-sm': '2rem',
    'display-md': '2.5rem',
  },
  
  fontWeight: {
    thin: 100,
    light: 300,
    normal: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
    extrabold: 800,
    black: 900,
  },
  
  lineHeight: {
    none: 1,
    compact: 1.2,
    tight: 1.25,
    dense: 1.3,
    snug: 1.375,
    comfortable: 1.4,
    normal: 1.5,
    relaxed: 1.625,
    loose: 2,
  },
  
  letterSpacing: {
    tighter: '-0.05em',
    tight: '-0.025em',
    normal: '0em',
    wide: '0.025em',
    wider: '0.05em',
    widest: '0.1em',
    caps: '0.5px',
  }
};

export const spacingTokens = {
  0: '0px',
  1: '0.25rem',
  2: '0.5rem',
  3: '0.75rem',
  4: '1rem',
  5: '1.25rem',
  6: '1.5rem',
  7: '1.75rem',
  8: '2rem',
  9: '2.25rem',
  10: '2.5rem',
  12: '3rem',
  16: '4rem',
  20: '5rem',
  24: '6rem',
  32: '8rem',
  40: '10rem',
  48: '12rem',
  56: '14rem',
  64: '16rem',
};

export const spacingExact = {
  hairline: '1px',
  xxs: '2px',
  xs: '4px',
  sm: '8px',
  md: '16px',
  lg: '24px',
  xl: '32px',
  '2xl': '48px',
  '3xl': '64px',
  micro: '3px',
  tight: '5px',
  compact: '6px',
  cozy: '10px',
  '7': '7px',
  '13': '13px',
  '14': '14px',
  '15': '15px',
  '18': '18px',
  '22': '22px',
  '52': '52px',
  '25': '25px',
  '27': '27px',
  '29': '29px',
  '30': '30px',
  '33': '33px',
  '34': '34px',
  '43': '43px',
  '44': '44px',
  '53': '53px',
  '54': '54px',
  '57': '57px',
  '60': '60px',
  '67': '67px',
  '68': '68px',
  '75': '75px',
  '92': '92px',
  '98': '98px',
  '110': '110px',
  '122': '122px',
  '124': '124px',
  '132': '132px',
  '157': '157px',
  '160': '160px',
  '170': '170px',
  '235': '235px',
  '240': '240px',
  '17': '17px',
  '35': '35px',
  '45': '45px',
  '50': '50px',
  '55': '55px',
  '63': '63px',
  '70': '70px',
  '76': '76px',
  '84': '84px',
  '90': '90px',
  '100': '100px',
  '200': '200px',
  '210': '210px',
  '250': '250px',
  'neg-1': '-1px',
  'neg-2': '-2px',
  'neg-4': '-4px',
  'neg-5': '-5px',
  'neg-6': '-6px',
  'neg-8': '-8px',
  'neg-9': '-9px',
  'neg-14': '-14px',
  'neg-16': '-16px',
  'neg-17': '-17px',
  'neg-18': '-18px',
  'neg-20': '-20px',
  'neg-25': '-25px',
  'neg-35': '-35px',
  'neg-67': '-67px',
  'neg-80': '-80px',
  'neg-93': '-93px',
  'neg-180': '-180px',
} as const;

export const radiusTokens = {
  none: '0px',
  sm: '0.125rem',
  base: '0.25rem',
  md: '0.375rem',
  lg: '0.5rem',
  xl: '0.75rem',
  '2xl': '1rem',
  '3xl': '1.5rem',
  full: '9999px',
};

/** Border width tokens (exact px for hairline / chrome borders) */
export const borderWidthTokens = {
  none: '0px',
  hairline: '0.5px',
  thin: '1px',
  emphasis: '1.5px',
  medium: '2px',
  bold: '2.5px',
  thick: '3px',
  heavy: '4px',
} as const;

/**
 * Control / icon / chrome size tokens (exact px for layout snapping).
 * Prefer these for width/height — not spacing tokens.
 */
export const sizeTokens = {
  xs: '4px',
  sm: '8px',
  md: '16px',
  lg: '24px',
  xl: '32px',
  '2xl': '48px',
  '3xl': '64px',
  '4xl': '80px',
  '5xl': '96px',
  '6xl': '96px',
  '12': '12px',
  '14': '14px',
  '18': '18px',
  '20': '20px',
  '28': '28px',
  '36': '36px',
  '40': '40px',
  '44': '44px',
  '56': '56px',
  colorBtn: '32px',
} as const;

export const shadowTokens = {
  none: 'none',
  sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
  base: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
  md: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
  lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
  xl: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
  '2xl': '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
  inner: 'inset 0 2px 4px 0 rgba(0, 0, 0, 0.06)',
};

export const animationTokens = {
  duration: {
    instant: '100ms',
    fast: '150ms',
    quick: '200ms',
    normal: '250ms',
    moderate: '300ms',
    slow: '350ms',
    slower: '500ms',
  },
  easing: {
    linear: 'linear',
    easeIn: 'cubic-bezier(0.4, 0, 1, 1)',
    easeOut: 'cubic-bezier(0, 0, 0.2, 1)',
    easeInOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
  },
};

export const motionTokens = {
  duration: animationTokens.duration,
  easing: animationTokens.easing,
  transition: {
    fast:   `${animationTokens.duration.fast} ${animationTokens.easing.easeInOut}`,
    base:   `${animationTokens.duration.normal} ${animationTokens.easing.easeInOut}`,
    slow:   `${animationTokens.duration.slow} ${animationTokens.easing.easeInOut}`,
    bounce: `${animationTokens.duration.slow} cubic-bezier(0.34, 1.56, 0.64, 1)`,
  },
};

export const zIndexTokens = {
  hide: -1,
  auto: 'auto',
  base: 0,
  docked: 10,
  above: 2,
  dropdown: 1000,
  sticky: 1100,
  banner: 1200,
  overlay: 1300,
  modal: 1400,
  popover: 1500,
  skipLink: 1600,
  toast: 1700,
  tooltip: 1800,
};

export const breakpointTokens = {
  xs: '320px',
  sm: '600px',
  md: '900px',
  lg: '1200px',
  xl: '1536px',
};


const _componentTokensBase = {
  button: {
    height: {
      small: '32px',
      medium: '40px',
      large: '48px',
    },
    padding: {
      small: '0 16px',
      medium: '0 24px',
      large: '0 32px',
    }
  },
  
  input: {
    height: {
      small: '32px',
      medium: '40px',
      large: '48px',
    },
    padding: {
      small: '0 12px',
      medium: '0 16px',
      large: '0 20px',
    }
  },
  
  card: {
    padding: {
      small: '16px',
      medium: '24px',
      large: '32px',
    }
  }
  ,
  alert: {
    padding: {
      small: '0.25rem 0.5rem',
      medium: '0.375rem 0.75rem',
      large: '0.5rem 1rem',
    },
    style: {
      style1Shadow: '0px 12px 20px -4px rgba(0, 0, 0, 0.15)',
      borderWidth: '1.5px',
      leftBorderWidth: '6px',
    },
    linkFontSize: '0.8125rem',
    linkMarginRight: '0.625rem',
  }
  ,
  container: {
    padding: spacingTokens[4],
  }
  ,
  chip: {
    focusRingWidth: '2px',
    disabledOpacity: '0.6',
  },
  toggleButton: {
    minHeight: {
      small: '32px',
      medium: '36px',
      large: '44px',
      largeMobile: '40px',
    },
    spacing: {
      xs: '4px',
      sm: '8px',
      md: '12px',
    },
    shadow: {
      selected: 'inset 0 0 0 1px currentColor',
      spaced: 'inset 0 0 0 1px rgba(0, 0, 0, 0.12)',
    }
  },
  aiAttachment: {
    minWidth: '273px',
    fabLeftOffset: '-18px',
    fabBottom: '10px',
    transformX: '30px',
    transformY: '97.5px',
  },
  aiIcon: {
    size: '22px',
  },
  aiTyping: {
    textareaHeight: '100px',
    autocompleteMinWidth: '190px',
    actionButtonMinWidth: '140px',
    fabLeftOffset: '-129px',
    actionButtonMarginRight: '5px',
    autocompleteMaxWidth: '260px',
  },
  chart: {
    pie3d: pie3dTokens,
    bar: {
      barchart1Height: '65vh',
      histogramSize: '50px',
      defaultHeight: '76vh',
      tabletHeight: '600px',
      pieHeight: '335px',
      historicHeight: '400px',
      /** Tall enough for 4 regions + bottom legend on narrow viewports. */
      historicMobileHeight: '460px',
      dataset: {
        ds1Bg: '#4BC0C0',
        ds1Border: '#4BC0C0',
        ds2Bg: '#36A2EB',
        ds2Border: '#36A2EB',
        datasetBg: '#4BC0C0',
        datasetBorder: '#36A2EB',
      }
    },
    boolean: {
      size: '20vh'
    },
    cylinder3d: {
      /** Matches Highcharts cylinder demo container height. */
      height: '400px',
      /** Narrow viewports: enough height for the 3D scene + horizontal age labels. */
      heightMobile: '340px',
      /** Plot / canvas fill width (full parent). */
      width: '100%',
      /** Cap width to parent. */
      maxWidth: '100%',
      /** Canvas fill height inside the plot. */
      canvasHeight: '100%',
      /** Standard content-box model for the plot shell. */
      boxSizing: 'border-box',
      /** Canvas display mode. */
      canvasDisplay: 'block',
      /** Center the plot / story shell horizontally. */
      marginInline: 'auto',
      /**
       * Highcharts default `colorByPoint` palette for the cylinder demo
       * (https://www.highcharts.com/demo/highcharts/3d-cylinder).
       */
      colors: [
        '#2caffe',
        '#544fc5',
        '#00e272',
        '#fe6a35',
        '#6b8abc',
        '#d568fb',
        '#2ee0ca',
        '#fa4b42',
        '#feb56a',
        '#91e8e1',
      ],
    },
  },
  accordion: {
    summary: {
      height: {
        small: '32px',
        medium: '48px',
        large: '64px',
      },
      paddingX: {
        small: '8px',
        medium: '16px',
        large: '24px',
      },
      contentMargin: {
        small: '6px',
        medium: '12px',
        large: '16px',
      },
      iconSize: {
        small: '16px',
        medium: '20px',
        large: '28px',
      }
    },
    details: {
      marginTop: '12px',
      marginRight: '12px',
      marginBottom: '20px',
      marginLeft: '12px',
      minHeight: '80px',
      paddingY: '16px'
    },
    disabledOpacity: '0.6'
  }
  ,
  fileUploader: {
    dropzone: {
      paddingY: '32px',
      paddingX: '24px',
      minWidth: '500px',
      minHeight: '60px',
      borderRadius: '8px',
      borderWidth: '2px'
    },
    iconSize: '32px',
    button: {
      minWidth: '120px',
    },
    controlRadius: '6px',
    disabledOpacity: '0.6',
    sidePaddingLeft: '8px',
    titleSizeLeft: '20px',
    infoSizeLeft: '15px',
    uploadPaddingY: '4px',
    uploadPaddingX: '13px',
    filenameHeight: '40px',
    hintRowHeight: '20px',
    hintPaddingRight: '10px',
    fileProgressHeight: '6px',
    fileProgressRadius: '3px'
  }
  ,
  menu: {
    listMinWidth: '180px',
    listMinWidthSmall: '140px',
    listMinWidthMedium: '180px',
    listMinWidthLarge: '260px',
    itemMinHeight: '40px',
    itemMinHeightSmall: '26px',
    itemMinHeightLarge: '56px',
    headerMarginBottom: '2px',
    focusRing: '2px',
    letterSpacing: '0.5px',
    mlmMinWidth: '220px',
    mlmRootOffset: '43px',
  }
  ,
  avatar: {
    size: {
      small: '28px',
      medium: '32px',
      large: '40px',
    },
    initialsFontSize: '0.875rem',
  },
  chat: {
    height: '600px',
    maxHeight: '80vh',
    videoMaxWidth: '600px',
    messageMaxWidth: '280px',
  }
  ,
  kanban: {
    headerBgDark: '#1f5fb9',
    subcardBgDark: '#9fbce6',
    subcardBorderDark: '#81a7d9',
    columnWidth: '300px',
    columnGap: '20px',
    cardMinHeight: '600px',
    cardMinWidth: '320px',
    addBoardMinWidth320: '320px',
    addBoardMinWidth280: '280px',
    subcardMinHeight: '133.6px',
    dropdownMinWidth: '125px',
    subcardPadding: '15px',
    subcardPaddingBottom: '15px',
    subcardPaddingInner: '8px',
    truncateMaxWidth: '265px',
    truncateHoverMaxWidth: '130px',
    btnMargin: '20px 0px 6px 0px',
    addBoardBtnPadding: '0px 6px',
    containerMobilePadding: '0px 16px 5px',
    addItemMargin: '6px 0px',
    subcardsContainerPadding: '0px 8px 8px 8px',
  },
  map: {
    heatmapPalette: [
      '#FFAF00',
      '#2CC1A5',
      '#26BEAE',
      '#E1CF00',
      '#FEA200',
      '#28C0AB',
      '#F94E00',
      '#CCDE00',
      '#F84A00',
      '#1DBBBC',
      '#FC4703',
      '#25BDB1',
    ],
  },
};
export const componentTokens = {
  ..._componentTokensBase,

  toolbar: {
    height: '40px',
    heightMobile: '32px',
    spacingXxs: spacingExact.xxs,
  },

  detailsPane: {
    width: '338.098px',
    height: '671px',
    padding: '14px 7px',
    headerMarginLeft: '17px',
    tabUnderlineOffset: '-2px',
    tabUnderlineHeight: '3px',
    activityItemPadding: '8px 5px',
    sectionLineHeight: '1px',
    agentCardBeforeWidth: '5px',
    agentNameMarginBottom: '3px',
    agentRadioSize: '16px',
    footerFixedMarginLeft: '-28px',
    footerButtonHeight: '36px',
    footerButtonMaxWidth: '360px',
    favouriteCardImageMaxWidth: '340px',
    carouselIndicatorsTop: '180px',
    thumbnailViewWidth: '329px',
    thumbnailViewHeight: '596px',
    downloadButtonContainerMarginRight: '3px',
    historyItemPadding: '10px 8px',
    historyIconSize: '36px',
    carouselMobileMarginRight: '-30px',
    carouselMobileHeight: '152px',
    mobileWidth: '281.098px',
    mobileHeight: '543px',
  },

  eSignature: {
    paddingBottom: '68px',
    controlsPadding: '14px 24px 12px',
    drawHeightCompact: '200px',
    compactMaxWidth: '420px',
    compactPaddingBottom: '56px',
    uploadPanelMaxWidth: '420px',
    uploadPanelPadding: '20px',
    fileButtonHeight: '32px',
    fileButtonMinWidth: '108px',
    fileButtonFontSize: '13px',
    fileButtonPadding: '0 12px',
    fileTextHeight: '32px',
    fileTextFontSize: '13px',
    fileTextPaddingHorizontal: '12px',
    fileDeleteHeight: '32px',
    fileDeletePaddingHorizontal: '8px',
    colorPaletteGap: '10px',
    colorButtonSize: '32px',
  },

  pagination: {
    itemSize: {
      xs: '18px',
      sm: '22px',
      md: '24px',
      lg: '28px',
      xl: '30px',
    },
    buttonMinWidth: '60px',
    textFieldWidth: '64px',
    smallGapOffset: '3px',
    dropdownMinWidth: '120px',
    fontSize: {
      xs: '0.65rem',
      sm: '0.7rem',
      md: '0.75rem',
      lg: '0.85rem',
    },
  },

  progress: {
    dashWidth: '50px',
    dashHeight: '5px',
    blockWidth: '80px',
    blockHeight: '40px',
    stepSize: '40px',
    stepSizeMobile: '30px',
    connectorWidth: '60px',
    connectorWidthMobile: '35px',
    innerDotSize: '20px',
    transition: '0.2s ease-in-out',
  },

  range: {
    maxWidthSm: '370px',
    maxWidthXs: '275px',
    sliderWidthMobile: '288px',
    sliderWidthTablet: '382px',
    disabledOpacity: '0.6',
  },

  emojiGenerator: {
    width: '360px',
    height: '420px',
    iconSizeSm: '29px',
    iconSizeXs: '22px',
    popoverWidth: '45px',
    inlineMinWidth: '36px',
    skinToneSize: '32px',
  },

  emptyState: {
    maxWidth: '640px',
    padding: '32px',
    buttonPadding: '6px 15px',
  },

  table: {
    stickyMaxHeight: '440px',
    actionsWidth: '120px',
    checkbox: {
      size: '18px',
      borderWidth: '2px',
      checkWidth: '6px',
      checkHeight: '10px',
      indeterminateWidth: '8px',
      indeterminateHeight: '2px',
      hoverRingSize: '4px',
      focusRingSize: '2px',
      disabledOpacity: '0.6',
    },
    focus: {
      ringWidth: '2px',
      ringOffset: '2px',
    },
  },

  popover: {
    containerMaxWidth: '400px',
    containerMinWidth: '200px',
    wideMinWidth: '300px',
    wideMaxWidth: '600px',
    narrowMinWidth: '150px',
    narrowMaxWidth: '250px',
    positionGridMaxWidth: '120px',
    listMobileMaxWidth: '220px',
    listMobileMinWidth: '120px',
  },

  adaptiveCards: {
    thumbWidth: '20px',
    minThumbWidth: '32px',
    minWidth: '90px',
    maxWidth: '120px',
    minWidth100: '100px',
    inputPaddingVertical: '1px',
    inputPaddingHorizontal: '16px',
    gapXxs: '2px',
    gapXs: '6px',
    gap: '14px',
    maxWidthSm: '50px',
    minWidthSm: '50px',
    maxWidthXs: '48px',
    maxWidthMd: '55px',
    iconWidth: '24px',
    borderWidth: '2px',
    minHeight200: '200px',
    minHeight160: '160px',
    minHeight120: '120px',
    minHeight48: '48px',
    fontSizeXxs: '9px',
    fontSizeSm: '13px',
    fontSizeMd: '15px',
    errorRing: '0 0 0 2px rgba(189,13,29,0.2)',
    imageListItemHeightMobile: '120px',
    footballLogoSizeMobile: '72px',
  },
};

/**
 * Surface / UI chrome tokens — named semantic aliases used by build-rds-css-vars.ts.
 * These are NOT raw palette entries; they carry intent (e.g. "code background").
 */
export const surfaceTokens = {
  /** Dark code-block background */
  codeBg: '#0b1220',
  /** Light code-block foreground */
  codeColor: '#e6eef6',

  /** Darkest neutral surface (light theme) */
  neutralDarker: '#202020',
  /** Dark neutral surface (light theme) */
  neutralDark: '#4C4C4C',
  /** Medium neutral surface (light theme) */
  neutralMedium: '#CDCDCD',
  /** Light neutral surface (light theme) */
  neutralLight: '#E1E3EA',

  /** Standard dark surface (cards, panels) */
  darkBase: '#424242',
  /** Hovered dark surface */
  darkHover: '#505050',
  /** Alternate dark surface */
  darkAlt: '#3a3a3a',
  /** Deep dark surface */
  darkDeep: '#2a2a2a',
  /** Elevated dark border */
  darkElevatedBorder: '#5a5a5a',
  /** Dark surface variant */
  darkVariant: '#303030',
  /** Selected dark surface */
  darkSelected: '#3b3b3b',
  /** Disabled dark surface */
  darkDisabled: '#272727',
  /** Container dark surface */
  darkContainer: '#4a4a4a',
  /** Surface hover (dark) */
  darkSurfaceHover: '#1F2123',
  /** Variant hover (dark) */
  darkVariantHover: '#b9b7b7',
  /** Disabled container (dark) */
  darkDisabledContainer: '#4a4a4a',
};

/**
 * Semantic button / interactive color tokens not covered by colorTokens palette.
 * These represent specific design decisions for interactive states.
 */
export const interactiveTokens = {
  /** Secondary button hover background */
  secondaryBgHover: '#EBDCFF',
  /** Secondary button active background */
  secondaryBgActive: '#D4BBFF',
  /** Secondary button text color */
  secondaryText: '#7825E9',
  /** Secondary button disabled text */
  secondaryTextDisabled: '#A875FF',

  /** Variant text background used for text-buttons hover (semi-transparent blue) */
  variantTextBg: 'rgba(60, 152, 255, 0.04)',

  /** Alert success border (uses primary purple brand) */
  alertSuccessBorder: '#7825E9',
  /** Alert error background */
  alertErrorBg: '#FFDAD6',
  /** Alert warning background (neutral mid) */
  alertWarningBg: '#FED99B',
};

/**
 * Alpha / overlay tokens — semi-transparent values used for overlays, actions, borders.
 */
export const alphaTokens = {
  /** Standard modal/overlay scrim */
  overlayDark: 'rgba(0, 0, 0, 0.5)',
  /** Heavy overlay scrim */
  overlayDarker: 'rgba(0, 0, 0, 0.7)',
  /** Semi-transparent grey overlay */
  overlaySemi: 'rgba(128, 128, 128, 0.4)',

  /** Hover state background (light) */
  actionHoverLight: 'rgba(0, 0, 0, 0.04)',
  /** Active state (light) */
  actionActiveLight: 'rgba(0, 0, 0, 0.54)',
  /** Disabled state (light) */
  actionDisabledLight: 'rgba(0, 0, 0, 0.26)',
  /** Disabled background (light) — MUI action.disabledBackground */
  actionDisabledBgLight: 'rgba(0, 0, 0, 0.12)',
  /** Selected state background (light) — MUI action.selected */
  actionSelectedLight: 'rgba(0, 0, 0, 0.08)',

  /** Hover state background (dark) */
  actionHoverDark: 'rgba(255, 255, 255, 0.08)',
  /** Active state (dark) */
  actionActiveDark: 'rgba(255, 255, 255, 0.16)',
  /** Disabled state (dark) */
  actionDisabledDark: 'rgba(255, 255, 255, 0.3)',
  /** Disabled background (dark) — MUI action.disabledBackground */
  actionDisabledBgDark: 'rgba(255, 255, 255, 0.12)',
  /** Selected state background (dark) — MUI action.selected */
  actionSelectedDark: 'rgba(255, 255, 255, 0.16)',

  /** Light-theme border with opacity */
  borderOpacityLight: 'rgba(0, 0, 0, 0.12)',
  /** Dark-theme border with opacity */
  borderOpacityDark: 'rgba(255, 255, 255, 0.12)',

  /** Placeholder text (light theme) */
  placeholderLight: 'rgba(0, 0, 0, 0.6)',
  /** Placeholder text (dark theme) */
  placeholderDark: 'rgba(255, 255, 255, 0.65)',

  /** Modal backdrop scrim */
  modalBackdrop: 'rgba(0, 0, 0, 0.5)',
  /** Light chart tick / label backdrop */
  backdropLight: 'rgba(255, 255, 255, 0.75)',
  /** Generic soft shadow color (slider thumbs, overlays) */
  shadowColor: 'rgba(0, 0, 0, 0.6)',

  /** Toggle group border (dark) */
  toggleGroupBorderDark: 'rgba(255, 255, 255, 0.23)',
  /** Toggle group disabled border (dark) */
  toggleGroupBorderDisabledDark: 'rgba(100, 100, 100, 0.5)',

  /** Elevation shadow level 2 (dark) */
  elevation2Dark: '0 4px 8px rgba(0, 0, 0, 0.6)',
  /** Focus ring elevation (dark) */
  elevationFocusDark: '0 0 0 1px rgba(255, 255, 255, 0.04)',
};

/**
 * Elevation shadow tokens for the shared CSS var map.
 * These are the Material-style layered shadows used by --rds-elevation-*.
 */
export const elevationTokens = {
  0: 'none',
  1: '0 1px 3px rgba(0, 0, 0, 0.12), 0 1px 2px rgba(0, 0, 0, 0.24)',
  2: '0 3px 6px rgba(0, 0, 0, 0.15), 0 2px 4px rgba(0, 0, 0, 0.12)',
  3: '0 10px 20px rgba(0, 0, 0, 0.15), 0 3px 6px rgba(0, 0, 0, 0.10)',
  4: '0 15px 25px rgba(0, 0, 0, 0.15), 0 5px 10px rgba(0, 0, 0, 0.05)',
  5: '0 20px 40px rgba(0, 0, 0, 0.20)',
};

/**
 * Dark-mode grid / data-table surface tokens.
 */
export const gridTokens = {
  bg: '#424242',
  bgAlt: '#3a3a3a',
  headerBg: '#424242',
  textSubtle: '#bdbdbd',
  border: '#5a5a5a',
};

/**
 * Dark-mode icon / text muted tokens.
 */
export const iconTokens = {
  mutedDark: '#B0B3B8',
  onSurfaceVariantDark: '#E1E6EB',
};

/**
 * Scrollbar tokens (dark mode).
 */
export const scrollbarTokens = {
  track: '#2a2a2a',
  thumb: '#555555',
  thumbHover: '#6a6a6a',
};

/**
 * App bar component tokens — dark-mode overrides that have no palette equivalent.
 */
export const appBarTokens = {
  /** Dark app bar background — deeper than page background */
  darkBg: '#181c20',
  /** Dark secondary-variant app bar background */
  darkSecondaryBg: '#7c2946',
  /** Dark badge background */
  darkBadgeBg: '#232e3a',
  /** Dark badge foreground — light blue accent */
  darkBadgeColor: '#90caf9',
};

/**
 * Misc UI tokens that don't fit other categories.
 */
export const miscTokens = {
  /** Offcanvas cancel / link color */
  offcanvasCancelColor: '#2196F3',
  /** Dark-mode disabled text */
  disabledTextDark: '#9e9e9e',
  /** Dark-mode border color */
  borderColorDark: '#44474A',
  /** Letter-spacing for MUI button (matches MUI default) */
  letterSpacingButton: '0.02857em',
  /** Backdrop blur value */
  backdropBlur: '2px',
  /** Focus ring offset */
  focusRingOffset: '2px',
  /** Base font size (px, for CSS var) */
  fontSizeBase: '14px',
};

/**
 * Spinner component tokens — fallback colors for the spinner variants.
 * These are used as CSS custom property defaults in rds-comp-spinner.scss.
 */
export const spinnerTokens = {
  primaryColor: '#1976d2',
  secondaryColor: '#6c757d',
  successColor: '#28a745',
  dangerColor: '#dc3545',
  warningColor: '#ffc107',
  infoColor: '#17a2b8',
  lightColor: '#f8f9fa',
  darkColor: '#343a40',
  animationDuration: '0.75s',
};

/**
 * These are defined as local CSS vars inside .rds-input and referenced by child rules.
 * Injecting them at :root ensures they are available even outside the .rds-input scope.
 */
export const inputTokens = {
  borderWidthThin: 'calc(var(--rds-spacing-xs) / 4)',
  borderWidthThick: 'calc(var(--rds-spacing-xs) / 2)',
  focusRingError: '0 0 0 var(--rds-input-border-width-thick) var(--rds-error-light)',
  paddingSmallY: 'calc(var(--rds-spacing-xs) / 2)',
  paddingSmallX: 'calc(var(--rds-spacing-sm) - var(--rds-input-border-width-thin))',
  paddingMediumY: 'var(--rds-spacing-xs)',
  paddingMediumX: 'calc(var(--rds-spacing-md) - var(--rds-spacing-xs))',
    /** Secondary button hover background */
  paddingLargeY: 'calc(var(--rds-spacing-sm) - var(--rds-input-border-width-thin))',
  paddingLargeX: 'calc(var(--rds-spacing-md) - var(--rds-input-border-width-thin))',
  muiPaddingSmallY: 'calc(var(--rds-spacing-sm) + (var(--rds-input-border-width-thin) / 2))',
  muiPaddingMediumY: 'calc(var(--rds-spacing-md) + (var(--rds-input-border-width-thin) / 2))',
  muiPaddingSmallX: 'var(--rds-spacing-sm)',
  muiPaddingMediumX: 'calc(var(--rds-spacing-xs) / 2)',
  muiPaddingLargeX: 'calc(var(--rds-input-border-width-thick) / 2)',
  labelLargeX: 'calc(var(--rds-spacing-md) - (var(--rds-input-border-width-thick) / 2))',
  labelLargeY: 'calc(var(--rds-spacing-lg) - (var(--rds-spacing-xs) / 2))',
  fontSizeLabel: 'var(--rds-font-size-sm)',
  asteriskOffset: 'calc(var(--rds-input-border-width-thick))',
  srOnlySize: 'var(--rds-input-border-width-thin)',
  srOnlyOffset: 'calc(var(--rds-input-sr-only-size) * -1)',
};

/**
 * Tooltip component tokens — arrow geometry and focus ring.
 */
export const tooltipTokens = {
  borderWidth: '1.5px',
  arrowOffset: '0.4em',
  arrowShadow: 'var(--rds-elevation-2)',
  focusRingWidth: '2px',
};

/**
 * E-signature component tokens.
 */
export const esignatureTokens = {
  drawHeight: '280px',
  spacingMd: 'var(--rds-spacing-md)',
};

/**
 * FAB menu component tokens.
 */
export const fabMenuTokens = {
  openHeight: '290px',
};

/**
 * AI gradient brand tokens for rds-comp-ai-gradient-text-with-icon.
 */
export const aiGradientTokens = {
  gradientStart: '#7825E9',
  gradientMid: '#E91E8C',
  gradientEnd: '#FF6B6B',
};

/**
 * Switch component tokens — disabled secondary background.
 */
export const switchTokens = {
  disabledSecondaryBg: 'rgba(24, 39, 187, 0.24)',
  disabledWarningBg: 'rgba(255, 152, 0, 0.24)',
  disabledDefaultBg: 'rgba(158, 158, 158, 0.24)',
  /** Track border radius for styled switches (exact 25px when requested) */
  trackBorderRadius: '25px',
};

/**
 * Semantic color aliases used in components but not covered by the main palette.
 * These provide stable names for colors that appear in multiple components.
 */
export const semanticAliasTokens = {
  /** Generic "dark" color (Bootstrap-style) */
  colorDark: '#343a40',
  /** Generic gray-500 (Bootstrap-style) */
  colorGray500: '#adb5bd',
  /** Generic icon color (neutral mid) */
  colorIcon: '#646464',
  /** Generic text color alias */
  colorText: 'var(--rds-text-primary)',
  /** Generic background color alias */
  colorBackground: 'var(--rds-background-default)',
  /** Background hover alias */
  backgroundHover: 'var(--rds-action-hover)',
  /** Action disabled background */
  actionDisabledBackground: 'var(--rds-background-surface)',
  /** Surface alt (slightly different from surface) */
  colorSurfaceAlt: 'var(--rds-background-surface)',
  /** Surface disabled */
  colorSurfaceDisabled: 'var(--rds-background-surface)',
  /** Switch label color */
  colorSwitchLabel: '#757575',
  /** On-secondary contrast text */
  colorOnSecondary: '#ffffff',
  /** Popover surface border */
    popoverSurfaceBorder: '1px solid var(--rds-border-default)',
  /** Sidebar overlay background */
  sidebarOverlayBg: 'var(--rds-action-hover)',
  /** Font size body alias */
  fontSizeBody: 'var(--rds-font-size-sm)',
  /** --- Component/alias tokens added for rds-counter refactor --- */
  /** Primary main token used by components */
  rdsPrimaryMain: colorTokens.primary[700],
  /** Primary darker/hover variant */
  rdsPrimaryDark: colorTokens.primary[750],
  /** Primary contrast text color */
  rdsPrimaryContrastText: '#ffffff',
  /** Primary hover alias (explicit) */
  rdsPrimaryHover: colorTokens.primary[750],
  /** Secondary text color alias */
  rdsTextSecondary: colorTokens.neutral[700],
  /** Default border color used across components */
  rdsBorderDefault: colorTokens.neutral[400],
  /** Medium border radius alias */
  rdsBorderRadiusMd: radiusTokens.md,
  /** Extra-extra-small spacing (used as 2px fallback) */
  rdsSpacingXxs: '2px',
  /** Focus ring width used by components as fallback */
  rdsFocusRingWidth: '2px',
  /** Action disabled color and background aliases */
  rdsActionDisabled: colorTokens.neutral[400],
  rdsActionDisabledBackground: colorTokens.neutral[100],
  /** Icon button focus color (used by rds-icon-button) */
  rdsIconButtonFocusColor: colorTokens.info[600],
  /** Tab selected accent (line-solid variants) */
  tabAccent: 'var(--rds-primary-main)',
  /** Tab selected background tint */
  tabAccentBg: 'color-mix(in srgb, var(--rds-primary-main) 30%, transparent)',
};

export const mapTokens = {
  heatmap: {
    color1:  '#FFAF00',
    color2:  '#2CC1A5',
    color3:  '#26BEAE',
    color4:  '#E1CF00',
    color5:  '#FEA200',
    color6:  '#28C0AB',
    color7:  '#F94E00',
    color8:  '#CCDE00',
    color9:  '#F84A00',
    color10: '#1DBBBC',
    color11: '#FC4703',
    color12: '#25BDB1',
  },
};

/**
 * Shared chart series + chrome palette.
 * Emitted as --rds-chart-series-* / --rds-chart-axis / --rds-chart-muted.
 * Prefer these over per-file hex in chart components and *.figma.tsx demos.
 */
export const chartPaletteTokens = {
  dataset: {
    teal: '#4BC0C0',
    blue: '#36A2EB',
  },
  /** Ordered series colors for multi-dataset / pie / doughnut / gauge charts */
  series: {
    1: '#FF6384',
    2: '#36A2EB',
    3: '#FFCE56',
    4: '#4BC0C0',
    5: '#FF9F40',
    6: '#9966FF',
    7: '#28A745',
    8: '#17A2B8',
    9: '#FFC107',
    10: '#FD7E14',
    11: '#6F42C1',
    12: '#DC3545',
  },
  /** Extra named colors used by area/stacked/radar demos */
  named: {
    cyanBright: '#4DCFFF',
    purple: '#863BFF',
    mint: '#62D5D9',
    lavender: '#928AE0',
    sand: '#EDB371',
    greenSoft: '#83BE5A',
    blueBright: '#059BFF',
    blueSolid: '#0000FF',
  },
  /** Axis ticks / labels / muted chrome (was hardcoded #666 across figma files) */
  axis: '#666666',
  muted: '#666666',
};

/** Emoji skin-tone modifier colors (Unicode standard) */
export const emojiSkinToneColors = {
  default:     '#FFD700',
  light:       '#F7E7CE',
  mediumLight: '#F3D2A2',
  medium:      '#D08B5B',
  mediumDark:  '#AE7242',
  dark:        '#7C4A2E',
};

/** E-signature pen color palette */
export const eSignaturePenColors = {
  black: '#000000',
  blue:  '#0066FF',
  red:   '#FF0000',
};

/** File-type icon colors */
export const fileTypeIconColors = {
  blue:      '#2534E9',
  pink:      '#F55385',
  orange:    '#E37933',
  lightGray: '#D4D7D6',
  yellow:    '#CBCB41',
  purple:    '#A074C4',
  red:       '#CC3E44',
  steel:     '#6D8086',
  darkSteel: '#41535B',
};

export const designTokens = {
  color: colorTokens,
  typography: typographyTokens,
  spacing: spacingTokens,
  radius: radiusTokens,
  borderWidth: borderWidthTokens,
  size: sizeTokens,
  shadow: shadowTokens,
  animation: animationTokens,
  zIndex: zIndexTokens,
  breakpoint: breakpointTokens,
  extendedBreakpoint: extendedBreakpointTokens,
  component: componentTokens,
  surface: surfaceTokens,
  interactive: interactiveTokens,
  alpha: alphaTokens,
  elevation: elevationTokens,
  grid: gridTokens,
  icon: iconTokens,
  scrollbar: scrollbarTokens,
  misc: miscTokens,
  appBar: appBarTokens,
  spinner: spinnerTokens,
  input: inputTokens,
  tooltip: tooltipTokens,
  esignature: esignatureTokens,
  fabMenu: fabMenuTokens,
  aiGradient: aiGradientTokens,
  switch: switchTokens,
  semanticAlias: semanticAliasTokens,
  map: mapTokens,
  chartPalette: chartPaletteTokens,
  fileTypeIcon: fileTypeIconColors,
  emojiSkinTone: emojiSkinToneColors,
  eSignaturePen: eSignaturePenColors,
};

export const syntaxTokens = {
  attribute: '#B16B00',
  attributeDark: '#FFB85C',
  function: '#D946EF',
  functionDark: '#F97EF3',
  keyword: '#2563EB',
  keywordDark: '#60A5FA',
  property: '#059669',
  propertyDark: '#10B981',
  selector: '#DC2626',
  selectorDark: '#F87171',
  string: '#16A34A',
  stringDark: '#4ADE80',
  tag: '#4F46E5',
  tagDark: '#818CF8',
  value: '#7C3AED',
  valueDark: '#A78BFA',
} as const;

export default designTokens;

export const componentStyleTokens = {
  'appbar-badge-bg-fallback': 'rgba(25, 118, 210, 0.1)',
  'audio-player-primary-container': 'rgba(25, 118, 210, 0.1)',
  'audio-player-primary-outline': 'rgba(25, 118, 210, 0.3)',
  'audio-player-primary-overlay': 'rgba(25, 118, 210, 0.2)',
  'audio-player-primary-overlay-soft': 'rgba(15, 119, 223, 0.2)',
  'audio-player-primary-overlay-strong': 'rgba(25, 118, 210, 0.3)',
  'audio-player-surface-disabled': 'rgba(108, 117, 125, 0.15)',
  'audio-player-volume-slider-height': '120px',
  'autocomplete-option-selected-bg': 'rgba(135, 46, 252, 0.12)',
  'autocomplete-overflow-chip-surface': 'rgba(45, 44, 44, 0.04)',
  'avatar-font-size-largest': '1.3125rem',
  'avatar-font-size-overflow-smallest': '0.5rem',
  'badge-shadow-color': 'rgba(108, 46, 183, 0.08)',
  'button-dropdown-menu-max-height': '220px',
  'button-dropdown-panel-min-width': '176px',
  'card-shadow-base': '#102d56',
  'color-picker-checkerboard': '#cccccc',
  'comments-box-send-button-min-width': '26px',
  'comp-map-heatmap-fade-lime': '#b5e43e',
  'comp-map-heatmap-fade-orange': '#fc4703',
  'comp-map-text': '#333333',
  'emoji-generator-focus-ring-color': 'rgba(59, 130, 246, 0.2)',
  'emoji-generator-hover-shadow-color': 'rgba(59, 130, 246, 0.3)',
  'kanban-surface-subtle': 'rgba(144, 76, 236, 0.04)',
  'layout-card-shadow-color': 'rgba(77, 82, 89, 0.07)',
  'loader-ball-amber': 'rgba(233, 169, 32, 0.75)',
  'loader-ball-cyan': 'rgba(111, 202, 220, 0.75)',
  'loader-ball-green': 'rgba(61, 184, 143, 0.75)',
  'loader-ball-pink': 'rgba(225, 20, 98, 0.75)',
  'notification-icon-size': '38px',
  'product-tour-dot-bg-color': 'rgba(124, 58, 237, 0.3)',
  'product-tour-dot-shadow-color': 'rgba(135, 46, 252, 0.15)',
  'product-tour-shadow-color': 'rgba(162, 89, 255, 0.18)',
  'toggle-button-border-disabled-base': '#646464',
  'adaptive-cards-error-font-size': '0.8rem',
  'adaptive-cards-league-letter-spacing': '0.3px',
  'adaptive-cards-line-height-tight': '1.1',
  'adaptive-cards-title-text-font-size': '1.3rem',
  'appbar-action-font-size-xs': '10px',
  'appbar-language-menu-max-height': '360px',
  'appbar-language-menu-max-height-sm': '300px',
  'appbar-language-menu-max-height-xs': '280px',
  'appbar-language-menu-max-width': '260px',
  'appbar-language-menu-width': '220px',
  'appbar-language-menu-width-sm': '180px',
  'appbar-line-height-tight': '1.1',
  'appbar-search-width-lg': '140px',
  'appbar-search-width-md': '120px',
  'appbar-settings-offset': '72px',
  'appbar-title-reserved-width': '130px',
  'avatar-name-line-height': '1.1',
  'badge-line-height': '20px',
  'badge-small-font-size': '0.625rem',
  'banner-primary-button-font-size': '0.8125rem',
  'bottom-navigation-icon-font-size': '1.4rem',
  'bottom-navigation-label-font-size-sm': '0.7rem',
  'button-dropdown-item-line-height': '1.35',
  'carousel-subtitle-font-size': '0.85rem',
  'carousel-subtitle-font-size-sm': '0.8rem',
  'code-snippet-line-number-line-height': '1.55',
  'comments-box-hover-duration': '0.12s',
  'comments-box-line-height-lg': '20px',
  'comments-box-line-height-md': '18px',
  'comments-box-line-height-sm': '16px',
  'contribution-label-letter-spacing': '-0.01em',
  'contribution-month-letter-spacing': '0.02em',
  'counter-footer-font-size': '1.1rem',
  'counter-header-font-size': '1.2rem',
  'dashboard-aside-width': '320px',
  'dashboard-badge-font-size': '10px',
  'dashboard-caption-font-size': '11px',
  'dashboard-chip-font-size': '12px',
  'dashboard-icon-box-size': '38px',
  'dashboard-label-font-size': '13px',
  'dashboard-sidebar-logo-height': '26px',
  'dashboard-tag-letter-spacing': '0.2px',
  'dashboard-title-letter-spacing': '-0.3px',
  'dashboard-value-letter-spacing': '-0.5px',
  'date-and-time-picker-font-size-sm': '0.8rem',
  'datepicker-font-size-md': '0.9rem',
  'datepicker-header-select-font-size': '0.8125rem',
  'dialog-content-line-height': '1.45',
  'dialog-line-height-md': '20px',
  'dialog-line-height-sm': '16px',
  'e-signature-disabled-text-line-height': '1.35',
  'e-signature-letter-spacing': '0.2px',
  'filter-button-header-title-line-height': '22px',
  'grid-control-min-width': '120px',
  'grid-edit-column-width': '150px',
  'grid-filter-label-min-width': '87px',
  'grid-font-size-xs': '10px',
  'grid-letter-spacing-caps': '0.3px',
  'grid-panel-border-radius': '4px',
  'kanban-board-small-font-size': '0.65rem',
  'list-secondary-line-height': '1.43',
  'list-subheader-line-height': '48px',
  'loader-bounce-easing': 'cubic-bezier(0.3, 1, 0, 1)',
  'loader-dash-duration': '1.4s',
  'loader-duration-1s': '1s',
  'loader-duration-1-5s': '1.5s',
  'loader-duration-2s': '2s',
  'loader-duration-2-5s': '2.5s',
  'loader-duration-3s': '3s',
  'loader-duration-5s': '5s',
  'loader-rolling-rock-easing': 'cubic-bezier(.79, 0, .47, .97)',
  'loader-rotate-delay': '0.1s',
  'map-label-letter-spacing': '0.2px',
  'menu-avatar-font-size': '0.5rem',
  'menu-enter-duration': '120ms',
  'menu-exit-duration': '80ms',
  'menu-item-font-size-lg': '1.0625rem',
  'menu-item-font-size-sm': '0.8rem',
  'multi-level-menu-item-line-height-lg': '24px',
  'popover-list-font-size': '0.95rem',
  'progress-indeterminate-duration': '1.5s',
  'spinner-large-line-height': '1.6',
  'switch-warning-base': '#ff9800',
  'tree-structure-color-duration': '0.12s',
  'typography-body1-letter-spacing': '0.00938em',
  'typography-body2-letter-spacing': '0.01071em',
  'typography-body2-line-height': '1.43',
  'typography-caption-letter-spacing': '0.03333em',
  'typography-caption-line-height': '1.66',
  'typography-h1-letter-spacing': '-0.01562em',
  'typography-h1-line-height': '1.167',
  'typography-h2-letter-spacing': '-0.00833em',
  'typography-h3-line-height': '1.167',
  'typography-h4-letter-spacing': '0.00735em',
  'typography-h4-line-height': '1.235',
  'typography-h5-line-height': '1.334',
  'typography-h6-letter-spacing': '0.0075em',
  'typography-h6-line-height': '1.6',
  'typography-overline-letter-spacing': '0.08333em',
  'typography-overline-line-height': '2.66',
} as const;

export const componentModeTokens = {
  light: {
    'audio-player-base-background': 'var(--rds-color-surface-variant)',
    'audio-player-base-color': 'var(--rds-color-on-surface-variant)',
    'audio-player-base-hover-disabled-background': 'var(--rds-color-primary-container)',
    'audio-player-base-hover-disabled-border-color': 'var(--rds-color-primary)',
    'audio-player-edition-btn-active-background': 'var(--rds-color-primary-container)',
    'audio-player-edition-btn-active-color': 'var(--rds-color-primary)',
    'audio-player-settings-modal-background': 'var(--rds-color-surface, white)',
    'backdrop-bg': 'var(--rds-overlay-dark)',
    'collapse-story-box-text': 'var(--rds-text-primary)',
    'collapse-story-box-variant-text': 'var(--rds-text-primary)',
    'date-and-time-picker-muidatecalendar-root-background': 'var(--rds-color-surface)',
    'date-and-time-picker-muidaycalendar-weekdaylabel-color': 'var(--rds-color-text-secondary)',
    'empty-state-title-color': 'var(--rds-text-primary)',
    'toast-accent-info-color': 'var(--rds-color-info, var(--rds-info-main))',
    'toast-accent-success-color': 'var(--rds-color-success, var(--rds-success-main))',
  },
  dark: {
    'audio-player-base-background': 'var(--rds-color-surface-overlay, color-mix(in srgb, var(--rds-color-white) 5%, transparent))',
    'audio-player-base-color': 'var(--rds-color-on-surface-overlay, color-mix(in srgb, var(--rds-color-white) 70%, transparent))',
    'audio-player-base-hover-disabled-background': 'var(--rds-color-primary-overlay-soft, var(--rds-audio-player-primary-overlay-soft))',
    'audio-player-base-hover-disabled-border-color': 'var(--rds-color-primary-light)',
    'audio-player-edition-btn-active-background': 'var(--rds-color-primary-overlay, var(--rds-audio-player-primary-overlay))',
    'audio-player-edition-btn-active-color': 'var(--rds-color-primary-light)',
    'audio-player-settings-modal-background': 'var(--rds-color-surface, black)',
    'backdrop-bg': 'rgba(128, 128, 128, 0.4)',
    'collapse-story-box-text': 'var(--rds-color-on-surface-dark)',
    'collapse-story-box-variant-text': 'color-mix(in srgb, var(--rds-color-black) 87%, transparent)',
    'date-and-time-picker-muidatecalendar-root-background': 'var(--rds-color-surface-dark)',
    'date-and-time-picker-muidaycalendar-weekdaylabel-color': 'var(--rds-color-text-secondary-dark)',
    'empty-state-title-color': 'var(--rds-neutral-0)',
    'toast-accent-info-color': 'var(--rds-color-on-surface, var(--rds-text-primary))',
    'toast-accent-success-color': 'var(--rds-color-primary, var(--rds-primary-main))',
  },
} as const;
