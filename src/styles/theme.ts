import { extendTheme, ThemeConfig, StyleFunctionProps } from "@chakra-ui/react";
import { keyframes } from "@emotion/react";

export const config: ThemeConfig = {
  initialColorMode: "light",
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
export const colors = {
  // Legacy token names are still referenced by Chakra components.
  brand: {
    gold: "#f47759", mauve: "#373532", blue: "#ae3119",
    navy: "#1c1b18", cream: "#f8f7f3",
    textDark: "#1c1b18", textLight: "#f8f7f3",
    startLight: "#1c1b18", endLight: "#aa341c",
    startDark: "#ff8266", endDark: "#f8f7f3",
  },
};

export const gradients = {
  cardBorderLight: `linear-gradient(45deg,
    ${colors.brand.navy} 0%,
    ${colors.brand.blue} 25%,
    ${colors.brand.cream} 50%,
    ${colors.brand.blue} 70%,
    ${colors.brand.blue} 85%,
    ${colors.brand.navy} 100%
  )`,
  cardBorderDark: `linear-gradient(45deg,
    ${colors.brand.gold} 0%,
    ${colors.brand.cream} 25%,
    ${colors.brand.navy} 50%,
    ${colors.brand.cream} 70%,
    ${colors.brand.cream} 85%,
    ${colors.brand.gold} 100%
  )`,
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
      transition: "background 0.4s ease, color 0.4s ease",
      fontFamily: "var(--sans)",
      minHeight: "100vh",
    },
  }),
};

export const hoverStyles = {
  brandHover: {
    _hover: {
      bg: "#9b2914", color:"white",
    },
  },
};

export const brandHover = {
  transform: "translateY(-2px)",
  transition: "all 0.3s ease",
  shadow: "sm",
};


export const effects = {
  glowLight: "none",
  glowDark: "none",
};


// 🌟 Animation réutilisable pour les GridItems
export const animations = {
  borderGlow: `${borderAnimation} 6s linear infinite`,
};


export const components = {
  Card: {
    baseStyle: (props: StyleFunctionProps) => ({
      bg:
        props.colorMode === "light"
          ? "rgba(255, 255, 255, 0.8)"
          : "#282723",
      borderRadius: "2xl",
      boxShadow:
        props.colorMode === "light"
          ? "0 4px 20px rgba(0,0,0,0.1)"
          : "0 4px 20px rgba(0,0,0,0.3)",
      backdropFilter: "blur(8px)",
      color:
        props.colorMode === "light"
          ? colors.brand.textDark
          : colors.brand.textLight,
      transition: "all 0.3s ease-in-out",
    }),
  },

  Button: {
    baseStyle: {borderRadius:"2px", fontWeight:600, letterSpacing:"-.01em", _focusVisible:{outline:"3px solid #d05538",outlineOffset:3}},
    variants:{solid:{bg:"brand.blue",color:"white",_hover:{bg:"#84200e"}}}
  },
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
