import React from 'react';
import Head from 'next/head';
import NextLink from 'next/link';
import { Box, Heading, Text, Button, VStack, SimpleGrid, Icon, Flex } from '@chakra-ui/react';
import { FaPaintBrush, FaGraduationCap, FaUsers, FaHandshake } from 'react-icons/fa';

import { Origin } from './Origin';
import { WorkFeed } from './WorkFeed';
import { useRescoeData } from './useRescoeData';
import DynamicCarousel from '../../../utils/DynamicCarousel';
import HeroSection from '../../../utils/HeroSection';
import RelatedFull from '../../../utils/RelatedFull';
import RelatedFullPoems from '../../../utils/RelatedFullPoemes';
import DerniersAdherents from '../association/Adherents/DerniersAdherents';
import FeaturedMembers from '../association/Adherents/FeaturedMembers';

// Adresses des artistes mis en avant dans « Artistes en résidence ».
const featuredAddresses = ['0xFa6d6E36Da4acA3e6aa3bf2b4939165C39d83879'];

const benefits = [
  {
    icon: FaPaintBrush,
    title: 'Créer et exposer',
    description:
      "Vos œuvres et poèmes signés, préservés sur blockchain. Des espaces d'exposition décentralisés, vivants et partagés.",
  },
  {
    icon: FaGraduationCap,
    title: 'Formations & ateliers',
    description:
      'Des ateliers ouverts — code, poésie, Web3 — pour toutes et tous, sans prérequis, dans un esprit de partage.',
  },
  {
    icon: FaUsers,
    title: 'Un réseau phygital',
    description:
      'Entre réel et numérique : rencontres, expositions et collaborations avec des artistes, poètes et développeurs.',
  },
  {
    icon: FaHandshake,
    title: 'Démarche solidaire',
    description:
      "Association loi 1901. Chaque adhésion soutient la transmission, la recherche et l'accès libre aux outils créatifs.",
  },
];

// Une section = un en-tête (étiquette, titre, chapeau) puis son contenu. Aucun effet : le contenu est lisible dès l'affichage.
function Section({
  eyebrow,
  title,
  lead,
  tint = false,
  narrow = false,
  children,
}: {
  eyebrow?: string;
  title: string;
  lead?: string;
  tint?: boolean;
  narrow?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Box
      as="section"
      bg={tint ? 'var(--wash)' : undefined}
      borderTop={tint ? '1px solid' : undefined}
      borderBottom={tint ? '1px solid' : undefined}
      borderColor="var(--rule)"
      py={{ base: 12, md: 16 }}
      px={{ base: 4, md: 8 }}
    >
      <VStack spacing={2} mb={{ base: 8, md: 10 }} textAlign="center">
        {eyebrow && (
          <Text fontSize="11px" letterSpacing="0.16em" textTransform="uppercase" fontWeight="600" color="var(--ember)">
            {eyebrow}
          </Text>
        )}
        <Heading as="h2" size="lg">
          {title}
        </Heading>
        {lead && (
          <Text fontSize="sm" color="var(--quiet)" maxW="500px" lineHeight="tall">
            {lead}
          </Text>
        )}
      </VStack>
      <Box maxW={narrow ? '1000px' : '1100px'} mx="auto">
        {children}
      </Box>
    </Box>
  );
}

const Home = () => {
  const { collections, collectionsWithNfts, allNfts, allHaikus, isLoading, failed, refetch } = useRescoeData();

  const nftCollections = collectionsWithNfts.filter((c: any) => c.nfts.length > 0);
  const haikuCollections = collectionsWithNfts.filter((c: any) => c.haikus.length > 0);

  return (
    <>
      <Head>
        <title>RESCOE — Art numérique, poésie et blockchain solidaire</title>
        <meta
          name="description"
          content="RESCOE : réseau expérimental pour artistes, poètes et codeurs. Créez, exposez et partagez vos œuvres NFT et haïkus on-chain. Adhérez à l'association."
        />
        <meta name="keywords" content="art numérique, poésie blockchain, NFT art, haïkus on-chain, réseau artistique solidaire, RESCOE" />
        <meta property="og:title" content="RESCOE — Art, Poésie & Blockchain Solidaire" />
        <meta property="og:description" content="Rejoignez le réseau RESCOE pour créer des œuvres numériques préservées sur blockchain. Ateliers, expositions, communauté ouverte." />
        <meta property="og:image" content="/visuels/origine/huile-v32_po-100.webp" />
        <meta property="og:url" content="https://rescoe.fr" />
        <meta name="twitter:card" content="summary_large_image" />
        <link rel="canonical" href="https://rescoe.fr/" />
        <script type="application/ld+json">
          {JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'Organization',
            name: 'RESCOE',
            description: 'Réseau Expérimental Solidaire de Crypto Œuvres Émergentes',
            url: 'https://rescoe.fr',
          })}
        </script>
      </Head>

      <Box w="100%">
        {/* 1. Introduction */}
        <VStack textAlign="center" spacing={{ base: 5, md: 6 }} py={{ base: 14, md: 20 }} px={{ base: 5, md: 8 }} maxW="760px" mx="auto">
          <Text
            fontSize="11px"
            letterSpacing="0.16em"
            textTransform="uppercase"
            fontWeight="600"
            color="var(--ember)"
            border="1px solid"
            borderColor="var(--rule)"
            px={4}
            py={1}
          >
            Association loi 1901 · Depuis 2018
          </Text>
          <Heading as="h1" size={{ base: 'xl', md: '2xl', lg: '3xl' }} maxW="680px">
            Art numérique, poésie et blockchain solidaire
          </Heading>
          <Text fontSize={{ base: 'md', md: 'lg' }} color="var(--quiet)" maxW="560px" lineHeight="tall">
            RESCOE connecte artistes, poètes et codeurs dans un réseau ouvert. Créez des œuvres préservées on-chain,
            participez aux ateliers, rejoignez une communauté qui expérimente ensemble.
          </Text>
          <Button as={NextLink} href="/adhesion" size="lg" px={{ base: 8, md: 12 }} py={7}>
            Rejoindre le réseau
          </Button>
          <Text fontSize="xs" color="var(--quiet)">
            Badge NFT unique · ~0,005 ETH · 2 minutes
          </Text>
        </VStack>

        {/* 2. À la une : la série en cours */}
        <Origin />

        {/* 3. Œuvre et poème du jour */}
        <Section
          eyebrow="Production en direct"
          title="Œuvre et poème du jour"
          lead="Chaque jour, une création de nos membres — signée et préservée on-chain."
          narrow
        >
          <HeroSection nfts={allNfts} haikus={allHaikus} />
        </Section>

        {/* 4. Accès libre à l'atelier */}
        <Section
          tint
          eyebrow="Accès libre"
          title="À l’atelier"
          lead="Deux outils pour essayer, sans adhésion : le code génératif et l'écriture de pages poétiques."
          narrow
        >
          <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
            <ToolCard href="/playground" label="Code génératif" action="Dessiner avec le code" />
            <ToolCard href="/atelier-poesie" label="Poésie" action="Composer une page" />
          </SimpleGrid>
        </Section>

        {/* 5. Ce que l'adhésion apporte */}
        <Section eyebrow="Adhérer à RESCOE" title="Ce que vous obtenez" lead="Un badge NFT unique, une communauté active, des ateliers ouverts.">
          <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} spacing={{ base: 4, md: 5 }}>
            {benefits.map((b) => (
              <VStack
                key={b.title}
                border="1px solid"
                borderColor="var(--rule)"
                p={{ base: 6, md: 7 }}
                h="100%"
                spacing={4}
                textAlign="center"
              >
                <Flex bg="var(--wash)" p={3} align="center" justify="center">
                  <Icon as={b.icon} boxSize={6} color="var(--ember)" />
                </Flex>
                <Heading as="h3" size="sm">
                  {b.title}
                </Heading>
                <Text fontSize="sm" color="var(--quiet)" lineHeight="tall">
                  {b.description}
                </Text>
              </VStack>
            ))}
          </SimpleGrid>
          <VStack mt={10} spacing={2}>
            <Button as={NextLink} href="/adhesion" variant="outline" px={8}>
              Adhérer maintenant
            </Button>
            <Text fontSize="xs" color="var(--quiet)">
              Association loi 1901 · badge on-chain · ~0,005 ETH
            </Text>
          </VStack>
        </Section>

        {/* 6. Le fil des œuvres du réseau */}
        <WorkFeed nfts={allNfts} poems={allHaikus} loading={isLoading} failed={failed} retry={refetch} />

        {/* 7. Collections : carrousel puis mix par collection */}
        <Section
          tint
          eyebrow="Les collections"
          title="Œuvres digitales & poèmes on-chain"
          lead="Explorez les créations des membres — signées et préservées sur la blockchain Base."
        >
          {collections.length > 0 ? (
            <DynamicCarousel nfts={allNfts} haikus={allHaikus} maxNfts={20} maxHaikus={20} />
          ) : (
            <Text textAlign="center" color="var(--quiet)" py={10} fontSize="sm">
              {failed ? 'Le catalogue est momentanément indisponible.' : 'Chargement des collections…'}
            </Text>
          )}

          {nftCollections.length > 0 && (
            <Box mt={16}>
              <Heading as="h3" size="md" textAlign="center" mb={8}>
                Œuvres NFT
              </Heading>
              {nftCollections.map((collection: any) => (
                <RelatedFull
                  key={`nft-${collection.id}`}
                  nft={collection.nfts[0]}
                  allNFTs={collection.nfts.slice(0, 5)}
                  title={collection.name}
                />
              ))}
            </Box>
          )}

          {haikuCollections.length > 0 && (
            <Box mt={16}>
              <Heading as="h3" size="md" textAlign="center" mb={8}>
                Poèmes Haïku
              </Heading>
              {haikuCollections.map((collection: any) => (
                <RelatedFullPoems
                  key={`poem-${collection.id}`}
                  haiku={collection.haikus[0]}
                  allHaikus={collection.haikus.slice(0, 5)}
                  title={collection.name}
                />
              ))}
            </Box>
          )}
        </Section>

        {/* 8. Artistes en résidence */}
        <Section
          eyebrow="Le réseau"
          title="Artistes en résidence"
          lead="Artistes, poètes et codeurs que nous accompagnons au fil des projets."
        >
          <FeaturedMembers addresses={featuredAddresses} />
          <Text textAlign="center" mt={6} fontSize="sm">
            <NextLink href="/residents">Les résidents →</NextLink> &nbsp;·&nbsp;{' '}
            <NextLink href="/association/adherent">Tous les membres →</NextLink>
          </Text>
        </Section>

        {/* 9. Communauté et appel final */}
        <Section
          tint
          eyebrow="La communauté"
          title="Ils viennent de rejoindre"
          lead="Découvrez les nouveaux membres et leurs créations."
        >
          <DerniersAdherents />
          <VStack
            mt={{ base: 12, md: 16 }}
            spacing={5}
            textAlign="center"
            py={{ base: 10, md: 14 }}
            px={{ base: 6, md: 12 }}
            maxW="580px"
            mx="auto"
            bg="var(--paper)"
            border="1px solid"
            borderColor="var(--rule)"
          >
            <Heading as="h2" size="xl">
              Rejoindre RESCOE
            </Heading>
            <Text fontSize={{ base: 'sm', md: 'md' }} color="var(--quiet)" lineHeight="tall" maxW="420px">
              Création, transmission et communauté autour de l'art numérique et poétique sur blockchain. Un badge NFT
              unique, des ateliers ouverts, une démarche solidaire.
            </Text>
            <Button as={NextLink} href="/adhesion" size="lg" px={10} py={7}>
              Adhérer en 2 minutes
            </Button>
            <Text fontSize="xs" color="var(--quiet)">
              Association loi 1901 · Sécurisé sur blockchain Base · Sans spéculation
            </Text>
          </VStack>
        </Section>
      </Box>
    </>
  );
};

function ToolCard({ href, label, action }: { href: string; label: string; action: string }) {
  return (
    <NextLink href={href}>
      <Box border="1px solid" borderColor="var(--rule)" bg="var(--paper)" p={6} h="100%" _hover={{ borderColor: 'var(--ember)' }}>
        <Text fontSize="11px" letterSpacing="0.16em" textTransform="uppercase" color="var(--ember)" fontWeight="600">
          {label}
        </Text>
        <Text mt={2} fontFamily="var(--display)" fontSize="xl">
          {action} →
        </Text>
      </Box>
    </NextLink>
  );
}

export default Home;
