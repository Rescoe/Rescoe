// src/components/containers/association/Formations/Ateliers.tsx
import React, { useEffect, useMemo, useState, useCallback } from "react";
import {
  Box,
  Button,
  useToast,
  Switch,
  Flex,
  Text,
  IconButton,
  Select,
  Collapse,
  Heading,
  Divider,
  HStack,
  VStack,
  Checkbox,
  Stack,
  Image,
  Spinner,
  Badge,
  SimpleGrid,
  Progress,
} from "@chakra-ui/react";
import { SlArrowRight, SlArrowLeft } from "react-icons/sl";
import Web3 from "web3";
import MessageEditions from "@/components/ABI/MessageEditions.json";
import useAteliersData from "@/hooks/useAteliersData";
import CopyableAddress from "@/hooks/useCopyableAddress";
import useEthToEur from "@/hooks/useEuro";
import { useAdherentFullData } from '@/hooks/useListAdherentData';
import CollectionsVignettes from '@/utils/CollectionsVignettes';
import NextLink from 'next/link';

export function getAteliersDuJourCalendar(enrichedAteliers: any[], date: Date = new Date()) {
  const startOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const endOfDay = startOfDay + 24 * 60 * 60 * 1000;

  return enrichedAteliers
    .filter((e) => {
      const time = e.rules?.datetime ? new Date(e.rules.datetime).getTime() : null;
      return time && time >= startOfDay && time < endOfDay;
    })
    .map((e) => ({
      id: e.raw?.id,
      title: e.rules?.title || e.cfg?.title || "Atelier sans titre",
      heure: e.rules?.datetime
        ? new Date(e.rules.datetime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        : null,
      type: e.rules?.type || e.cfg?.type || "autre",
      formateur: e.rules?.splitAddress || e.cfg?.splitAddress || null,
      hashtag: e.rules?.hashtag || e.cfg?.hashtag || null,
    }));
}



function AteliersCalendarView() {

const {
  messages,          // Raw messages (pour debug, affichage brut, etc.)
  enriched,          // Array d’ateliers enrichis (pour liste détaillée)
  filteredByDate,
  calendarDays,
  availableTypes,
  availableSplitAddresses,
  currentMonthBase,
  daysInMonthGrid,
  onChainDataByMsgId,
  mintingIds,
  showPast,
  setShowPast,
  monthOffset,
  setMonthOffset,
  selectedDate,
  setSelectedDate,
  filters,
  setFilters,
  openPanels,
  setOpenPanels,
  openDetails,
  setOpenDetails,
  mintAtelierTicket,
  togglePanel,
  toggleDetails,
  rulesCfg,
  computeMintDurationSeconds,
  getMessageImage,
} = useAteliersData();

// dans ton composant
const [today] = useState(new Date());
//console.log(onChainDataByMsgId);

const { data: adherentData, loading: loadingAdherent, error: adherentError } = useAdherentFullData(availableSplitAddresses);

// juste après les imports
const TYPE_COLORS: Record<string, string> = {
  atelier: "#378060",     // vert
  appel: "#af3d25",       // jaune
  defi: "#82726c",        // bleu
  evenement: "#db6144",   // orange
  default: "#94A3B8"      // gris clair
};

function formatDateKey(d: Date) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getLocalDateKey(dateString: string) {
  const d = new Date(dateString);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getLocalDateKeyFromDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}



const renderDayEvents = () => {
  // Si pas de date, on n'affiche rien
  const dateToShow = selectedDate || today;
  if (!dateToShow) return <Text color="var(--quiet)">Sélectionne une date dans le calendrier pour voir les ateliers du jour.</Text>;

  const todayKey = getLocalDateKey(today.toISOString());
  const dateToShowKey = selectedDate ? getLocalDateKey(selectedDate.toISOString()) : todayKey;

  const dayEvents = Object.values(calendarDays)
    .flat()
    .filter((e: any) => {
      const evKey = getLocalDateKey(e.rules.datetime);
      if (evKey !== dateToShowKey) return false;
      if (!showPast && e.rules.datetime && new Date(e.rules.datetime).getTime() < Date.now()) return false;
      if (filters.type !== "all" && (e.rules.type || e.cfg?.type) !== filters.type) return false;
      if (filters.splitAddress !== "all" && (e.rules.splitAddress || e.cfg?.splitAddress || "") !== filters.splitAddress) return false;
      return true;
    })
    .sort((a: any, b: any) => (a.rules.datetime ? new Date(a.rules.datetime).getTime() : 0) - (b.rules.datetime ? new Date(b.rules.datetime).getTime() : 0));

  if (dayEvents.length === 0) return <Text color="var(--quiet)">Aucun atelier ce jour-là.</Text>;

  return dayEvents.map((entry: any) => {
    const { raw: msg, rules, cfg } = entry;
    const isFuture = !!rules.datetime && (new Date(rules.datetime).getTime() > Date.now());
    const open = !!openPanels[msg.id];
    const typeColor = cfg?.color || TYPE_COLORS[rules.type] || TYPE_COLORS.default;
    const leftColor = typeColor;
    const onChain = onChainDataByMsgId[msg.id];
    const placesDIspo = onChain?.remaining ?? 0;
    const placesTot = onChain?.totalEditions ?? 0;
    const placesRes = (placesTot - placesDIspo) || 0;
    const priceEth = rules.price ?? cfg?.price;
    const priceEur = priceEth && ethPrice ? (priceEth * ethPrice).toFixed(2) : null;
    const addr = rules.splitAddress || cfg?.splitAddress;
    const adherent = addr ? adherentData?.[addr] : null;

    //Pour la jauge UI :
    const percent = placesTot > 0 ? (placesRes / placesTot) * 100 : 0;

    const collectionsArray = Array.isArray(adherent?.collections) ? adherent.collections : [];
    const lastCollections = [...collectionsArray.slice(-5)].reverse();

    return (
      <Flex
        key={msg.id}
        direction="column"
        border="1px solid #333"
        borderRadius="16px"
        borderColor={typeColor}
        overflow="hidden"
        mb={4}
        bg={isFuture ? "var(--paper)" : "var(--wash)"}
        _hover={{ transform: "scale(1.01)", transition: "0.2s" }}
      >
        <Box w="6px" mb={4} />
        <Text fontWeight="bold">{rules.title || cfg?.title || "Atelier sans titre"}</Text>

        <Box flex="1" p={4}>
          <Flex direction="column" mb={2}>
            <HStack justify="space-between" w="100%">
              <Box flex="1" display={{ base: "block", md: "flex" }} alignItems={{ md: "center" }}>
                <Text fontSize="sm">{entry.hashtag || cfg?.label || cfg?.hashtag}</Text>
                {rules?.type && (
                  <Badge ml={2} backgroundColor={leftColor} color="#fff">
                    {rules.type}
                  </Badge>
                )}
              </Box>

              <VStack align="flex-end" spacing={0} display={{ base: "block", md: "flex" }} alignItems={{ md: "flex-end" }}>
                <Text fontSize="sm" color="var(--quiet)">
                  {rules.datetime ? new Date(rules.datetime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "Heure non définie"}
                </Text>
                <NextLink href={`/u/${addr}`} passHref>
                  <Badge fontSize="xs" color={typeColor}>
                    {adherent?.name || addr || "Formateur non défini"}
                  </Badge>
                </NextLink>
              </VStack>
            </HStack>

            <Flex mt={2} gap={2} wrap="wrap" justify={{ base: "center", md: "flex-start" }}>
              {adherent?.name && <CollectionsVignettes creator={addr} />}
            </Flex>
          </Flex>

          <Box bg="var(--paper)" borderRadius={6} p={2} fontSize="xs" color="var(--quiet)">
            <pre style={{ whiteSpace: "pre-wrap" }}>{msg.content}</pre>
          </Box>

          <Text fontWeight="bold">Places restantes :</Text>

                        <Progress
                        value={percent}
                        size="sm"
                        colorScheme={
                          placesDIspo === 0
                            ? "red"
                            : placesDIspo <= Math.ceil(placesTot * 0.2)
                            ? "orange"
                            : "green"
                        }
                        borderRadius="md"
                        hasStripe
                        isAnimated
                      />

                      <HStack justify="space-between" mt={1}>
                        <Text fontSize="xs" color="gray.500">
                          0
                        </Text>
                        <Text fontSize="xs" color="gray.500">
                          {placesTot > 0 ? placesTot : "∞"} places
                        </Text>
                      </HStack>

                      {placesDIspo === 0 && (
                        <Badge colorScheme="red" mt={2}>
                          Complet
                        </Badge>
                      )}


          <Collapse in={open} animateOpacity>
            <Box fontSize="sm" mb={3}>
            {/*
              <strong>Equivalent :</strong> {priceEth ? `${priceEth} ETH` : "Non défini"} <br />

              <strong>Places :</strong> {rules.maxEditions ?? cfg?.maxEditions ?? "Illimité"} <br />
              <strong>Places déjà réservées :</strong> {placesRes} {placesRes === rules.maxEditions && <Badge colorScheme="red" ml={2}>Complet</Badge>} <br />
              <strong>Places restantes :</strong> {placesDIspo} {placesDIspo === 0 && <Badge colorScheme="red" ml={2}>Complet</Badge>} <br />
*/}


              <strong>Durée :</strong> {rules.dureeAtelier ?? cfg?.defaultDuration ?? "Non précisée"} <br />
              {rules.splitAddress && <><strong>Formateur :</strong> {rules.splitAddress}<br /></>}
              <Box mt={2}>
                <Text fontWeight="bold" mb={1}>Image associée :</Text>
                <Image
                  src={getMessageImage(msg, onChain) || "/placeholder.jpg"}
                  alt={rules.title || "atelier image"}
                  maxH="260px"
                  borderRadius="8px"
                  objectFit="contain"
                  mx="auto"
                />
              </Box>
            </Box>
          </Collapse>

          <Flex gap={3} alignItems="center">
            <Button size="sm" colorScheme="red" onClick={() => mintAtelierTicket(entry)} isLoading={mintingIds.includes(msg.id)}>
              Réserver
            </Button>
            <Divider orientation="vertical" h="20px" borderColor="whiteAlpha.300" />
            <Text fontSize="sm">
              <strong>Prix :</strong> {priceEur ? `${priceEur} €` : "—"}
            </Text>
          </Flex>

          <Flex mt={2} direction="column">
            <Button size="sm" variant="outline" onClick={() => togglePanel(msg.id)}>
              {open ? "Fermer les détails" : "Voir plus"}
            </Button>

            <Collapse in={open}>
              <Box mt={2}>
                <Text fontSize="sm">Contactez {adherent?.name || addr || "Rescoe"} sur Discord pour plus d'information</Text>
              </Box>
            </Collapse>
          </Flex>
        </Box>
      </Flex>
    );
  });
};

// Fonction pour vérifier si un event s'étend sur plusieurs jours
const isMultiDay = (ev: any) => {
  if (!ev.rules.startDate || !ev.rules.endDate) return false;
  const start = new Date(ev.rules.startDate);
  const end = new Date(ev.rules.endDate);
  return (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24) >= 1;
};

const { ethPrice, loading: ethLoading, error: ethError } = useEthToEur();

  // ---------- UI render ----------
  return (
    <Box w="full" maxW="100%" overflow="hidden">
      <Flex
    mb={6}
    direction={['column', 'row']} // colonne sur mobile, ligne sur desktop
    align={['center', 'center']}
    justify="space-between"
    gap={4} // espace entre les éléments
  >
    {/* Titre principal */}
    <Heading as="h1" className="journal-title">Ateliers et formations</Heading>

    {/* Date sélectionnée + nombre d’ateliers */}
    <Box textAlign={['center', 'center']}>
      <Heading fontSize={['lg', 'xl']} fontWeight="bold">
        {selectedDate
          ? selectedDate.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })
          : today.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
      </Heading>
      <Text fontSize="sm" color="var(--quiet)">
        {(() => {
          const dateToShow = selectedDate || today;
          const key = getLocalDateKeyFromDate(dateToShow);

          const count = Object.values(calendarDays)
            .flat()
            .filter(e => getLocalDateKey(e.rules.datetime) === key)
            .length;

          return `${count} atelier${count > 1 ? 's' : ''}`;
        })()}
      </Text>



    </Box>

  </Flex>


        {/* Conteneur principal responsive */}
        <Flex
          gap={6}
          alignItems="flex-start"
          flexDirection={['column', 'column', 'row']} // col on mobile, row on md+
        >

          {/* Calendrier */}
          <Box
            flex="2"
            border="1px solid var(--rule)"
            borderRadius={8}
            p={3}
            width="100%" // s'assure prise pleine largeur sur mobile
            maxW={['100%', '100%', '600px']} // max width sur desktop
          >
            <Flex justify="space-between" align="center" mb={2}>
              <HStack>
                <IconButton aria-label="prev" onClick={() => setMonthOffset((o) => o - 1)} size="sm">
                  <SlArrowLeft />
                </IconButton>
                <Text fontWeight="bold" fontSize="md">
                  {currentMonthBase.toLocaleString(undefined, { month: "long", year: "numeric" })}
                </Text>
                <IconButton aria-label="next" onClick={() => setMonthOffset((o) => o + 1)} size="sm">
                  <SlArrowRight />
                </IconButton>
              </HStack>

{/*              <Select
                size="sm"
                w="150px"
                value={filters.type}
                onChange={(e) => setFilters((f) => ({ ...f, type: e.target.value }))}
              >
                <option value="all">Tous types</option>
                {availableTypes.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Select>
*/}
            </Flex>

            {/* Calendrier */}
            <Box
              display="grid"
              gridTemplateColumns="repeat(7,1fr)"
              gap={1}
              mb={3}
              overflowX="auto"
            >
              {["D", "L", "Mar", "Mer", "J", "V", "S"].map((d) => (
                <Box key={d} textAlign="center" fontWeight="bold" fontSize="xs">{d}</Box>
              ))}

              {(() => {
                const startWeekday = new Date(currentMonthBase.getFullYear(), currentMonthBase.getMonth(), 1).getDay();
                return new Array(startWeekday).fill(0).map((_, i) => <Box key={`b-${i}`} />);
              })()}

              {daysInMonthGrid.map((d) => {
                const key = d.toISOString().slice(0, 10);
                const events = calendarDays[key] || [];
                return (
                  <Box
                    key={key}
                    textAlign="center"
                    p={1}
                    borderRadius={4}
                    cursor="pointer"
                    onClick={() => setSelectedDate(new Date(d))}
                    _hover={{ bg: "var(--wash)" }}
                  >
                    <Text fontSize="xs">{d.getDate()}</Text>
                    {events.slice(0, 4).map((ev: any, i: number) => {
                      const type = ev.cfg?.type || ev.rules?.type;
                      const color = ev.cfg?.color || TYPE_COLORS[type] || TYPE_COLORS.default;
                      const multi = isMultiDay(ev);
                      return (
                        <Box
                          key={`${ev.raw?.id || i}-${type}`}
                          w={multi ? "100%" : 2}
                          h={multi ? "4px" : 2}
                          borderRadius={multi ? "4px" : "50%"}
                          bg={color}
                          mt={multi ? 0.5 : 0}
                        />
                      );
                    })}
                  </Box>
                );
              })}
            </Box>

            <Divider my={3} />

            {/* Légende dynamique avec couleurs exactes */}
            <Stack direction="row" spacing={3} wrap="wrap">

              {Object.values(
                daysInMonthGrid
                  .flatMap((d) => {
                    const key = d.toISOString().slice(0, 10);
                    const events = calendarDays[key] || [];
                    return events.map((ev: any) => {
                      const type = ev.cfg?.type || ev.rules?.type || "default";
                      const color =
                        ev.cfg?.color ||
                        (ev.rules?.hashtag ? rulesCfg[ev.rules.hashtag]?.color : null) ||
                        TYPE_COLORS[type] ||
                        TYPE_COLORS.default;
                      return { type, color };
                    });
                  })
                  .reduce((acc, curr) => {
                    // Ne garder que le premier event par type
                    if (!acc[curr.type]) acc[curr.type] = curr;
                    return acc;
                  }, {} as Record<string, { type: string; color: string }>)
              ).map(({ type, color }) => (
                <HStack key={type} spacing={2}>
                  <Box w={3} h={3} borderRadius="50%" bg={color} />
                  <Text fontSize="xs" color="var(--quiet)">{type}</Text>
                </HStack>
              ))}
            </Stack>


          </Box>

        {/* details / day list */}
        <Box flex="3">
        <SimpleGrid minChildWidth="300px" gap={4}>

        <Stack
          direction={['column', 'row']} // column sur mobile, row sur md+
          spacing={4}                  // espace entre les éléments
          mb={4}
          align="flex-start"
        >
          <Select
            value={filters.type}
            onChange={(e) => setFilters((f) => ({ ...f, type: e.target.value }))}
            width={['100%', '220px']} // plein largeur sur mobile, fixe sur desktop
          >
            <option value="all">Tous types</option>
            {availableTypes.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </Select>
          <Select
            value={filters.splitAddress}
            onChange={(e) => setFilters((f) => ({ ...f, splitAddress: e.target.value }))}
            width={['100%', '260px']}
          >
            <option value="all">Tous les formateurs</option>
            {adherentData &&
              Object.entries(adherentData).map(([address, data]: [string, any]) => (
                <option key={address} value={address}>
                  {data.name || address}
                </option>
              ))}
          </Select>

          {/* Switch pour afficher les ateliers passés */}
          <Flex justify ='right' textAlign='right'>
            <Text as="span" mr={2}>Ateliers passés</Text>
            <Switch isChecked={showPast} onChange={(e) => setShowPast(e.target.checked)} />
          </Flex>

        </Stack>

          <Box>

          {renderDayEvents()}

          </Box>

          </SimpleGrid>

        </Box>
      </Flex>
    </Box>
  );
};

export default AteliersCalendarView; // L'export se fait ici
