import { extendTheme, ThemeConfig, StyleFunctionProps } from "@chakra-ui/react";
import { keyframes } from "@emotion/react";

export const config: ThemeConfig = {
  initialColorMode: "dark",
  useSystemColorMode: false,
};


// 💫 Animation pulsante avec couleur dynamique
export const pulse = (color: string) => keyframes`
  0% { box-shadow: 0 0 0 0 ${color}99; }
  70% { box-shadow: 0 0 0 15px ${color}00; }
  100% { box-shadow: 0 0 0 0 ${color}00; }
`;

// 🌈 Animation de bordure dynamique
export const borderAnimation = keyframes`
  0% { background-position: 0% 50%; }
  100% { background-position: 400% 50%; }
`;

//Fond cream
// Les teintes décoratives de Chakra (rose, violet, turquoise, orange…) sont ramenées à deux familles :
// bleu (identité du site) et or (accent, avertissements). Rouge et vert restent pour erreurs et succès.
const blueScale = { 50:"#eaf2f8",100:"#cfe1ee",200:"#a5c6de",300:"#78a6c9",400:"#4a83ad",500:"#1f6290",600:"#00416a",700:"#00355a",800:"#012a47",900:"#011c39" };
const goldScale = { 50:"#fffbe8",100:"#fff4c4",200:"#ffeda6",300:"#f6dd7e",400:"#e8c95a",500:"#d4b13f",600:"#b8962f",700:"#8f7424",800:"#66521a",900:"#3d3110" };

export const colors = {
  // Legacy token names are still referenced by Chakra components.
  // Palette d'origine du site (bleu nuit + or). Une seule source : les variables CSS de site.css
  // (--paper, --ink, --accent, --ember) en reprennent les valeurs.
  brand: {
    gold: "#FFEDA6", mauve: "#0F314F", blue: "#00416A",
    navy: "#011C39", cream: "#FFFBE8",
    textDark: "#011C39", textLight: "#F7F5EC",
    startLight: "#011C39", endLight: "#00416A",
    startDark: "#FFEDA6", endDark: "#F7F5EC",
  },
  teal: blueScale, cyan: blueScale, purple: blueScale, pink: blueScale, blue: blueScale,
  orange: goldScale, yellow: goldScale,
};

// Plus de dégradés de bordure : un trait uni (bleu en clair, or en sombre). Les noms sont conservés
// parce que plusieurs composants les importent.
export const gradients = {
  cardBorderLight: `linear-gradient(${colors.brand.blue}, ${colors.brand.blue})`,
  cardBorderDark: `linear-gradient(${colors.brand.gold}, ${colors.brand.gold})`,
};

export const Backgrounds = {
  cardBorderLight: colors.brand.cream,  // couleur claire
  cardBorderDark: colors.brand.navy,    // couleur foncée
};

export const styles = {
  global: (props: any) => ({
    body: {
      bgGradient:
        props.colorMode === "light"
          ? `linear(to-b, ${colors.brand.cream}, ${colors.brand.cream})`
          : `linear(to-b, ${colors.brand.navy}, ${colors.brand.navy})`,
      color:
        props.colorMode === "light"
          ? colors.brand.textDark
          : colors.brand.textLight,
      
      fontFamily: "var(--sans)",
      minHeight: "100vh",
    },
  }),
};

export const hoverStyles = {
  brandHover: {
    _hover: {
      bg: "#002f4d", color:"white",
    },
  },
};

export const brandHover = {
  transform: "none",
  transition: "background .15s ease, color .15s ease",
};


export const effects = {
  glowLight: "none",
  glowDark: "none",
};


// 🌟 Animation réutilisable pour les GridItems
export const animations = {
  borderGlow: "none",
};


export const components = {
  Card: {
    baseStyle: (props: StyleFunctionProps) => ({
      bg:
        props.colorMode === "light"
          ? "var(--paper)"
          : "var(--wash)",
      borderRadius: "2px",
      boxShadow: "none",
      border: "1px solid var(--rule)",

      color:
        props.colorMode === "light"
          ? colors.brand.textDark
          : colors.brand.textLight,

    }),
  },

  Button: {
    baseStyle: {borderRadius:"2px", fontWeight:600, letterSpacing:"-.01em", _focusVisible:{outline:"3px solid #FFEDA6",outlineOffset:3}},
    variants:{solid:(props: StyleFunctionProps)=>({
      bg: props.colorMode==="light"?"#00416A":"#2A6AA3", color:"white",
      _hover:{bg: props.colorMode==="light"?"#002f4d":"#3a7cb8", _disabled:{bg: props.colorMode==="light"?"#00416A":"#2A6AA3"}},
    })}
  },
  // Menus, listes, champs, fenêtres : un seul aspect, aplat et trait fin, couleurs du site.
  Menu: {
    baseStyle: {
      list: { bg: "var(--paper)", color: "var(--ink)", border: "1px solid", borderColor: "var(--rule)", borderRadius: "2px", boxShadow: "none", py: 1, minW: "14rem" },
      item: { bg: "transparent", color: "var(--ink)", _hover: { bg: "var(--wash)" }, _focus: { bg: "var(--wash)" } },
    },
  },
  Popover: { baseStyle: { content: { bg: "var(--paper)", color: "var(--ink)", border: "1px solid", borderColor: "var(--rule)", borderRadius: "2px", boxShadow: "none" } } },
  Modal: { baseStyle: { dialog: { bg: "var(--paper)", color: "var(--ink)", border: "1px solid", borderColor: "var(--rule)", borderRadius: "2px", boxShadow: "none" }, overlay: { bg: "blackAlpha.600", backdropFilter: "none" } } },
  Drawer: { baseStyle: { dialog: { bg: "var(--paper)", color: "var(--ink)", boxShadow: "none" }, overlay: { bg: "blackAlpha.600", backdropFilter: "none" } } },
  Input: { defaultProps: { variant: "outline" }, variants: { outline: { field: { bg: "transparent", border: "1px solid", borderColor: "var(--rule)", borderRadius: "2px", _hover: { borderColor: "var(--quiet)" }, _focusVisible: { borderColor: "var(--ember)", boxShadow: "none", outline: "2px solid var(--ember)", outlineOffset: "1px" } } } } },
  Textarea: { variants: { outline: { bg: "transparent", border: "1px solid", borderColor: "var(--rule)", borderRadius: "2px", _hover: { borderColor: "var(--quiet)" }, _focusVisible: { borderColor: "var(--ember)", boxShadow: "none", outline: "2px solid var(--ember)", outlineOffset: "1px" } } } },
  Select: { variants: { outline: { field: { bg: "transparent", border: "1px solid", borderColor: "var(--rule)", borderRadius: "2px", _hover: { borderColor: "var(--quiet)" }, _focusVisible: { borderColor: "var(--ember)", boxShadow: "none", outline: "2px solid var(--ember)", outlineOffset: "1px" } } } } },
  Tooltip: { baseStyle: { bg: "var(--ink)", color: "var(--paper)", borderRadius: "2px", boxShadow: "none" } },
  Heading: {
    baseStyle: (props: StyleFunctionProps) => ({
      color: props.colorMode==="light"?colors.brand.navy:colors.brand.cream,
      fontFamily:"var(--display)", fontWeight:400, letterSpacing:"-.032em",lineHeight:"1.12",
      textTransform:"none",
    }),
    sizes: {
      xl: { fontSize: ["3xl", "4xl", "5xl"] },
      lg: { fontSize: ["2xl", "3xl"] },
      md: { fontSize: ["xl", "2xl"] },
      sm: { fontSize: "lg" },
    },
  },

};


const theme = extendTheme({
  config,
  colors,
  styles,
  components,
  hoverStyles,
  gradients,
  effects,
  animations,
brandHover,
pulse,
});

export default theme;
