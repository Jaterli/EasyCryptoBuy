import { createSystem, defineConfig } from "@chakra-ui/react";
import { defaultSystem } from "@chakra-ui/react";

const customTheme = defineConfig({
  cssVarsPrefix: "ui",
  theme: {
    tokens: {
      fonts: {
        heading: { value: "'Space Grotesk', Inter, system-ui, sans-serif" },
        body: { value: "Inter, system-ui, sans-serif" },
        mono: { value: "'JetBrains Mono', ui-monospace, monospace" },
      },
      colors: {
        // Paleta de marca: índigo, la misma de la landing page
        brand: {
          50: { value: "#EEF2FF" },
          100: { value: "#E0E7FF" },
          200: { value: "#C7D2FE" },
          300: { value: "#A5B4FC" },
          400: { value: "#818CF8" },
          500: { value: "#6366F1" },
          600: { value: "#4F46E5" },
          700: { value: "#4338CA" },
          800: { value: "#3730A3" },
          900: { value: "#312E81" },
          950: { value: "#1E1B4B" },
        },
        ink: {
          900: { value: "#0B1020" },
          850: { value: "#0E1428" },
          800: { value: "#121A30" },
          700: { value: "#1E2640" },
          600: { value: "#26304F" },
        },
      },
    },
    semanticTokens: {
      colors: {
        // colorPalette="brand"
        brand: {
          solid: { value: { base: "{colors.brand.600}", _dark: "{colors.brand.400}" } },
          contrast: { value: { base: "white", _dark: "{colors.ink.900}" } },
          fg: { value: { base: "{colors.brand.700}", _dark: "{colors.brand.300}" } },
          muted: { value: { base: "{colors.brand.100}", _dark: "{colors.brand.900}" } },
          subtle: { value: { base: "{colors.brand.50}", _dark: "#1A2346" } },
          emphasized: { value: { base: "{colors.brand.200}", _dark: "{colors.brand.800}" } },
          focusRing: { value: { base: "{colors.brand.500}", _dark: "{colors.brand.400}" } },
        },
        // Superficies de Chakra (menús, diálogos, inputs) alineadas con el tema
        bg: {
          DEFAULT: { value: { base: "#F7F8FC", _dark: "{colors.ink.900}" } },
          panel: { value: { base: "white", _dark: "{colors.ink.800}" } },
          subtle: { value: { base: "#F1F3FA", _dark: "{colors.ink.850}" } },
          muted: { value: { base: "#E8EBF5", _dark: "{colors.ink.700}" } },
        },
        fg: {
          DEFAULT: { value: { base: "#141A2E", _dark: "#E2E8F0" } },
          muted: { value: { base: "#55607A", _dark: "#94A3B8" } },
        },
        border: {
          DEFAULT: { value: { base: "#E2E6F0", _dark: "{colors.ink.700}" } },
          muted: { value: { base: "#EBEEF5", _dark: "#1A2138" } },
        },
      },
    },
  },
  globalCss: {
    "html": {
      colorPalette: "brand",
    },
    ":root, :host": {
      // Tema claro
      "--bg-color": "#F7F8FC",
      "--bg-color-secondary": "#EEF2FF",
      "--text-color": "#141A2E",
      "--border-color": "#CBD2E1",
      "--hover-border-color": "#94A0B8",
      "--focus-border-color": "#6366F1",
      "--focus-shadow-color": "rgba(99, 102, 241, 0.2)",
      "--error-color": "#DC2626",
      "--button-bg-color": "transparent",
      "--button-hover-bg-color": "#EEF2FF",
      "--separator": "#E2E6F0",
      "--card-bg-color": "#FFFFFF",
      "--card-border-color": "#E2E6F0",
      "--accent-color": "#4F46E5",
      "--success-color": "#15803D",
      "--nav-bg-color": "rgba(255, 255, 255, 0.85)"
    },
    ".dark": {
      // Tema oscuro: azul tinta
      "--bg-color": "#0B1020",
      "--bg-color-secondary": "#121A30",
      "--text-color": "#E2E8F0",
      "--border-color": "#334166",
      "--hover-border-color": "#4B5A85",
      "--focus-border-color": "#818CF8",
      "--focus-shadow-color": "rgba(129, 140, 248, 0.3)",
      "--error-color": "#F87171",
      "--button-bg-color": "transparent",
      "--button-hover-bg-color": "#1A2346",
      "--separator": "#1E2640",
      "--card-bg-color": "#121A30",
      "--card-border-color": "#222B47",
      "--accent-color": "#818CF8",
      "--success-color": "#34D399",
      "--nav-bg-color": "rgba(11, 16, 32, 0.85)"
    },
    "body": {
      bg: "var(--bg-color)",
      color: "var(--text-color)",
      fontFamily: "body",
      transition: "background-color 0.3s ease"
    },
    ".chakra-heading": {
      fontFamily: "heading",
      letterSpacing: "-0.01em",
    },
    "h1.chakra-heading": {
      color: "var(--text-color)",
      fontSize: "3xl"
    },
    "nav":{
      bgColor: "var(--nav-bg-color)",
      backdropFilter: "blur(10px)",
      borderBottom: "1px solid var(--separator)",
    },
    ".separator": {
      borderColor: "var(--separator)",
      opacity: 0.7
    },
    
    ".cart-item" :{
      borderBottom: "1px solid var(--border-color)",
      padding: "8px",
      _last: {
         borderBottom: "none" 
      }
    },
    ".form": {
      width: "95%",
      padding: "1.2rem",
      margin: "0 auto",
      border: "1px solid var(--border-color)",
      borderRadius: "12px",
      backgroundColor: "varnav-bg-color)",
      transition: "all 0.3s ease",

      _dark: {
        borderColor: "var(--border-color)"
      },

      "@media screen and (min-width: 768px)": {
        width: "600px",      
        "& .field": {
          gridTemplateColumns: "1fr 2fr",
          gap: "1rem"
        }
      },

      "@media screen and (min-width: 1024px)": {
        width: "700px",
      },

      "& .field-label": {
        fontWeight: "600",
        color: "var(--text-color)",
        fontSize: "0.95rem"
      },

      "& input, & select, & textarea": {
        backgroundColor: "var(--bg-color)",
        color: "var(--text-color)",
        border: "2px solid var(--border-color)",
        borderRadius: "8px",
        transition: "all 0.2s ease",
        
        _hover: {
          borderColor: "var(--hover-border-color)",
          boxShadow: "0 0 0 1px var(--hover-border-color)"
        },
        
        _focus: {
          borderColor: "var(--focus-border-color)",
          boxShadow: "0 0 0 3px var(--focus-shadow-color)",
          outline: "none"
        },
        
        _placeholder: {
          color: "var(--border-color)"
        }
      },

      "& .field-input--error": {
        borderColor: "var(--error-color) !important",
        boxShadow: "0 0 0 1px var(--error-color)"
      },

      "& .field-error": {
        color: "var(--error-color)",
        fontSize: "0.8rem",
        marginTop: "0.25rem"
      },
    },

    "table": {
      width: "100%",
      borderCollapse: "separate",
      borderSpacing: "0",
      
      "& tr": {
        borderBottom: "1px solid",
        borderColor: {
          base: "var(--separator)",
          _dark: "var(--border-color)"
        },
        transition: "background-color 0.2s ease",
        
        _hover: {
          bgColor: "var(--button-hover-bg-color)",
        }
      },
      
      "& thead th": {
        fontWeight: "600",
        background: "var(--bg-color-secondary)",
        py: "1rem",
        position: "sticky",
        top: 0,
        backdropFilter: "blur(8px)",
      },
      
      "& td": {
        py: "1rem",
        verticalAlign: "middle"
      },
    },

    "[class^='chakra-checkbox']": {
      borderColor: {
        base: "var(--separator)",
        _dark: "var(--border-color)"
      },
    },

    "nav a button.chakra-button, .chakra-drawer__body a button": {
      bgColor: "var(--button-bg-color)",
      color: {
        base: "var(--text-color)",
        _dark: "var(--text-color)"
      },
      _hover: {
        bgColor: "var(--button-hover-bg-color)",
      },
    },
      "a.active button.chakra-button": {
        bgColor: "var(--button-hover-bg-color)",
        color: "var(--accent-color)",
        fontWeight: "600"
    },    

    // ".card": {
    //       bg: "var(--card-bg-color)",
    //       border: "1px solid var(--border-color)",
    //       borderRadius: "12px",
    //       p: "24px",
    //       boxShadow: "0 2px 4px rgba(0,0,0,0.05)",
    //       _dark: {
    //         boxShadow: "0 2px 4px rgba(0,0,0,0.2)"
    //       },
    //       transition: "all 0.3s ease",
    //       _hover: {
    //         transform: "translateY(-2px)",
    //         boxShadow: "0 4px 6px rgba(0,0,0,0.1)"
    //       }
    //     },

    ".chakra-card__root": {
      borderColor: "var(--card-border-color) !important",
      borderWidth: "1px",
      borderStyle: "solid",
      bg: "var(--card-bg-color) !important",
      borderRadius: "16px",
      boxShadow: "0 1px 2px rgba(20, 26, 46, 0.04), 0 4px 16px rgba(20, 26, 46, 0.04)",
      _dark: {
        boxShadow: "0 1px 2px rgba(0,0,0,0.3)"
      },
    }
  }
});

export default customTheme;

export const customSystem = createSystem(
  defaultSystem._config,
  customTheme,
  { disableLayers: true }
);

// Update: npx @chakra-ui/cli typegen ./theme.ts