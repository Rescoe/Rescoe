import {isSeason} from "@/lib/season";
import {accountItems, type AccountItem} from "@/lib/accountMenu";
import {useRouter} from "next/router";
import { Box, Badge, Tooltip, Container, Button, Menu, MenuButton, MenuList, MenuItem, Drawer, DrawerBody, DrawerCloseButton, DrawerContent, DrawerHeader, DrawerOverlay, useDisclosure, HStack, VStack, Flex, useColorModeValue, useTheme } from '@chakra-ui/react';
import { FaBug, FaEye, FaEyeSlash, FaBars } from 'react-icons/fa';

import { ChevronDownIcon } from '@chakra-ui/icons';
import React, { useRef, useState, useEffect } from 'react';
import { ColorModeButton } from '../../../components/elements/ColorModeButton';
import { NavBar } from '../../../components/elements/navigation/NavBar';

import { ConnectBouton } from '../ConnectBouton';
import { SoldeWallet } from '../ConnectBouton';

import { GenerativeLogo } from '../../../components/elements/RescoeLogo';
import NextLink from 'next/link';
import { useAuth } from '@/utils/authContext';
import Insecte from '../MoovingInsect';
import SelectInsect from '../InsectSelector';

import { Insect } from '../InsectSelector';

import { motion } from "framer-motion";

const MotionMenuButton = motion(MenuButton);

import { brandHover, hoverStyles } from "@styles/theme"; //Style

// Adresses des résidents vérifiés (badge ✓ sur le menu du compte)
const RESIDENT_ADDRESSES = [
  "0x552C63E3B89ADf749A5C1bB66fE574dF9203FfB4".toLowerCase(),
] as const;

const AccountMenu: React.FC<{
  items: AccountItem[];
  isResident?: boolean;
  onLogout: () => void;
}> = ({ items, isResident = false, onLogout }) => (
  <Menu>
    <MenuButton as={Button} className="origin-account" aria-label="Mon compte">
      <HStack spacing={2}>
        <span>
          <img src="/visuels/origine/RescoleoptereInsecteNoir.png" alt="" />
        </span>
        <Box>Mon espace</Box>
        <SoldeWallet compact={false} showAddress={false} />
        {isResident && (
          <Badge bg="brand.gold" color="black" variant="solid" px={1.5} fontSize="9px" borderRadius="full" title="Résident vérifié">
            ✓
          </Badge>
        )}
      </HStack>
    </MenuButton>
    <MenuList>
      {items.map((item) => (
        <MenuItem as="a" key={item.href + item.label} href={item.href}>
          {item.label}
        </MenuItem>
      ))}
      <MenuItem onClick={onLogout}>Déconnexion</MenuItem>
    </MenuList>
  </Menu>
);


const Header = () => {
  const headerRef = useRef<HTMLDivElement>(null);
  const theme = useTheme();

  const MotionButton = motion(Button)
  const MotionBadge = motion(Badge);

  const {
    isAuthenticated,
    isAdmin,
    isArtist,
    isPoet,
    isTrainee,
    isContributor,
    address,
    isMember,
    role,
    web3,
    provider,
    connectWallet,
    connectWithEmail,
    logout,
    roleLoading,
    isLoading,
  } = useAuth();

  // ✅ ÉTAT CENTRALISÉ : est-ce que l'utilisateur actuel est résident ?
  const [isResident, setIsResident] = useState(false);
  const [evolutionCount, setEvolutionCount] = useState(0);

  // ✅ boxShadowHover DÉPLACÉ ICI (FIX ERREUR)
  const boxShadowHover = useColorModeValue(
    "0 0 15px rgba(1, 28, 57, 0.25)",      // light — navy
    "0 0 15px rgba(238, 212, 132, 0.25)"  // dark
  );

  // ✅ FONCTION UTILITAIRE pour vérifier si une adresse est résidente
  const checkIsResident = (userAddress: string | null): boolean => {
    if (!userAddress) return false;
    return RESIDENT_ADDRESSES.includes(userAddress as string);
  };

  // ✅ VERIFICATION AUTOMATIQUE à chaque changement d'adresse
  // ✅ REMPLACEZ TOUT le useEffect (lignes ~200-260) par ÇA :
useEffect(() => {
  const residentStatus = checkIsResident(address);
  setIsResident(residentStatus);

  // ✅ UN SEUL OBJET avec TOUTES les valeurs ACTUELLES
  const authData = {
    isAuthenticated,
    address,
    role,
    isAdmin,
    isArtist,
    isPoet,
    isTrainee,
    isContributor,
    isMember,
    web3,
    provider,
    connectWallet,
    connectWithEmail,
    logout,
    roleLoading,
    isLoading,
    isResident: residentStatus,  // ✅ isResident inclus !
  } as any;

  // ✅ ASSIGNATION DIRECTE (pas d'update ligne par ligne)
  (window as any).RESCOE_AUTH = authData;

}, [
  address, isAuthenticated, role, isAdmin, isArtist, isPoet,
  isTrainee, isContributor, isMember, web3, provider,
  roleLoading, isLoading, connectWallet, connectWithEmail, logout
]);


  const [isInsectVisible, setIsInsectVisible] = useState(true);
  const [selectedInsect, setSelectedInsect] = useState<Insect | null>(null);
  const [insectImage, setInsectImage] = useState<string | null>(null);
  const { isOpen, onOpen, onClose } = useDisclosure();

  const toggleInsectVisibility = () => {
    setIsInsectVisible((prev) => !prev);
  };

  const handleSelectInsect = (insect: Insect) => {
    setSelectedInsect(insect);
    localStorage.setItem('savedInsect', JSON.stringify(insect));
    //console.log(selectedInsect);
    setInsectImage(insect.image);
  };

  useEffect(() => {
    const savedVisibility = localStorage.getItem('insectVisibility');
    if (savedVisibility !== null) {
      setIsInsectVisible(JSON.parse(savedVisibility));
    }
  }, []);

  useEffect(() => {
    const savedInsect = localStorage.getItem('savedInsect');
    if (savedInsect) {
      try {
        const insect = JSON.parse(savedInsect);
        setSelectedInsect(insect);
        setInsectImage(insect.image);
      } catch (error) {
        console.error("Erreur lors de la récupération de l'insecte : " );
      }
    }
  }, []);

  // Quand une évolution/éclosion se produit → vider l'insecte sélectionné du cache localStorage
  // L'URL de l'image change (nouveau startTimestamp) → on force un re-select depuis InsectSelector
  useEffect(() => {
    const handleDataChanged = () => {
      localStorage.removeItem("savedInsect");
      setSelectedInsect(null);
      setInsectImage(null);
    };
    window.addEventListener("RESCOE_DATA_CHANGED", handleDataChanged);
    return () => window.removeEventListener("RESCOE_DATA_CHANGED", handleDataChanged);
  }, []);

  useEffect(() => {

  const handleEvolutionUpdate = (event: any) => {
    const count = event?.detail ?? 0;
    setEvolutionCount(count);
  };

  window.addEventListener(
    "RESCOE_EVOLUTION_COUNT",
    handleEvolutionUpdate as EventListener
  );

  return () => {
    window.removeEventListener(
      "RESCOE_EVOLUTION_COUNT",
      handleEvolutionUpdate as EventListener
    );
  };

}, []);

  useEffect(() => {
    localStorage.setItem('insectVisibility', JSON.stringify(isInsectVisible));
  }, [isInsectVisible]);

  const season=isSeason();
  const router=useRouter()
  const nav = [["Découvrir","/"],["Galerie","/galerie/art"],...(season?[["Éditions","/editions"]]:[]),["Les membres","/association/adherent"],["Atelier","/playground"],["L’association","/association/rescoe"],["Néo","/neo"]]
  const shortcuts = isAuthenticated ? accountItems({isAdmin,isPoet,isTrainee,isMember,season}).map(i=>[i.label,i.href]) : [["Adhérer","/adhesion"]]
  return (
    <Box ref={headerRef} role="banner" className="mast">
      <Container maxW="container.xl" px={{base:5,md:9}}>
        <div className="mast-row">
          <NextLink className="wordmark" href="/" aria-label="RESCOE, accueil">
            <img width="181" src="/visuels/origine/RescoleoptereBlanc.png" alt="RESCOE" />
          </NextLink>
          <nav className="main-nav" aria-label="Navigation principale">
            {nav.map(([title,url])=><NextLink key={url} href={url} aria-current={router.pathname===url || (url==="/" && (/^\/(galerie|editions|poemsId|oeuvresId|generativeId)(\/|$)/.test(router.pathname))) ? "page":undefined}>{title}</NextLink>)}
          </nav>
          <div className="mast-actions">
            <ColorModeButton/>
            <button type="button" className="open-nav" onClick={onOpen} aria-label="Ouvrir le menu de navigation"><FaBars/></button>
          </div>
          <HStack className="account-nav" aria-label="Actions utilisateur">
            {!isAuthenticated ? (
              <>
                <NextLink href="/adhesion" className="chakra-button">Adhérer</NextLink>
                {season ? <Button onClick={connectWallet}>Se connecter</Button> : <ConnectBouton />}
              </>
            ) : (
              <>
                {!(isMember || isAdmin) && (
                  <NextLink href="/adhesion" className="chakra-button">Adhérer</NextLink>
                )}
                <AccountMenu
                  items={accountItems({ isAdmin, isPoet, isTrainee, isMember, season })}
                  isResident={isResident}
                  onLogout={logout}
                />
              </>
            )}
            {/* ✅ MENU INSECTE (inchangé) */}
            {isAuthenticated && isMember && role !== "non-member" && (
              <HStack spacing={4} cursor="pointer" aria-label="Menu insecte">
                <Menu>
                <MotionMenuButton
                  as={Button}
                  position="relative" aria-label="Mes insectes"
                >
                  <FaBug />
                  {evolutionCount > 0 && (
                    <MotionBadge
                      position="absolute"
                      top="-6px"
                      right="-6px"
                      bg="brand.gold"
                      color="black"
                      fontSize="9px"
                      borderRadius="full"
                      px={1.5}
                      animate={{
                        scale: [1, 1.25, 1],
                        opacity: [1, 0.6, 1]
                      }}
                      transition={{
                        duration: 1.2,
                        repeat: Infinity
                      }}
                    >
                      {evolutionCount}
                    </MotionBadge>
                  )}
                </MotionMenuButton>

                  <MenuList
                    bg="gray.800"
                    borderColor="brand.cream"
                    minW="0"
                    w={{ base: "92vw", md: "320px" }}
                    maxW="92vw"
                    overflowX="hidden"
                  >                    <Box mt={4} display="flex" justifyContent="center" />
                    <MenuItem onClick={toggleInsectVisibility}>
                      {isInsectVisible ? (
                        <>
                          <FaEyeSlash />
                          <Box ml={2}>Cacher</Box>
                        </>
                      ) : (
                        <>
                          <FaEye />
                          <Box ml={2}>Voir</Box>
                        </>
                      )}
                    </MenuItem>
                    <Box as="div" p={2} w="100%" maxW="100%" overflow="hidden">
                      <SelectInsect onSelect={handleSelectInsect} />
                    </Box>
                  </MenuList>
                </Menu>
              </HStack>
            )}



          </HStack>
        </div>

        {/* Affichage insecte (inchangé) */}
        {isAuthenticated && isInsectVisible && selectedInsect && (
          <Box mt={4} display="flex" justifyContent="center" aria-live="polite" aria-atomic="true">
            <Insecte
              headerRef={headerRef}
              selectedInsect={selectedInsect.image}
              level={selectedInsect.level ?? 0}
            />
          </Box>
        )}

        {/* Drawer mobile (inchangé) */}
        <Drawer isOpen={isOpen} onClose={onClose} placement="right" size="xs" returnFocusOnClose>
          <DrawerOverlay />
          <DrawerContent bg="gray.900" color="gray.100">
            <DrawerCloseButton _focus={{ boxShadow: 'outline' }} />
            <DrawerHeader
              borderBottomWidth="1px"
              borderBottomColor="brand.cream"
              display="flex"
              alignItems="center"
              justifyContent="space-between"
              pr={12}   // espace pour la croix
            >
              <Box>Menu</Box>
              <ColorModeButton />
            </DrawerHeader>

            <DrawerBody>
              <VStack align="start" spacing={4}>
                {[...nav,["Poésie","/galerie/poesie"],["Art génératif","/galerie/generative"],...shortcuts,["Contact","/association/contact"],["FAQ","/association/faq"]].map(([label,url])=><NextLink href={url} key={url} onClick={onClose}>{label}</NextLink>)}
                {!season && <NavBar/>}
              </VStack>

            </DrawerBody>
          </DrawerContent>
        </Drawer>
      </Container>
    </Box>
  );
};

export default Header;
