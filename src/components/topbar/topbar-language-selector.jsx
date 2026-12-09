"use client";

import MenuItem from "@mui/material/MenuItem";
import TouchRipple from "@mui/material/ButtonBase";

// MUI ICON COMPONENTS
import ExpandMore from "@mui/icons-material/ExpandMore";

// TRANSLATION
import { useTranslation } from "react-i18next";

// GLOBAL CUSTOM COMPONENTS
import BazaarMenu from "components/BazaarMenu";

// ==============================================================

// ==============================================================

export default function LanguageSelector({ languages }) {
  const { i18n } = useTranslation();
  const handleChangeLanguage = (lang) => {
    i18n.changeLanguage(lang);
  };
  const languageMap = languages || {};
  const activeLanguage = languageMap[i18n.language]
    ? i18n.language
    : languageMap.en
      ? "en"
      : Object.keys(languageMap)[0];
  const selectedLanguage = languageMap[activeLanguage] || { title: "English" };
  return (
    <BazaarMenu
      handler={(e) => (
        <TouchRipple className="handler marginRight" onClick={e}>
          <span className="menuTitle">{selectedLanguage.title}</span>
          <ExpandMore fontSize="inherit" />
        </TouchRipple>
      )}
      options={(onClose) => {
        return Object.keys(languageMap).map((lang) => (
          <MenuItem
            className="menuItem"
            key={languageMap[lang].title}
            onClick={() => {
              handleChangeLanguage(lang);
              onClose();
            }}
          >
            <span className="menuTitle">{languageMap[lang].title}</span>
          </MenuItem>
        ));
      }}
    />
  );
}
