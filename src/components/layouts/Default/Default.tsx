import { FC, ReactNode } from 'react';
import { Container } from '@chakra-ui/react';
import { Footer } from '../../modules/Footer';
import { Header } from '../../modules/Header';

import Head from 'next/head';

const Default: FC<{ children: ReactNode; pageName: string }> = ({ children, pageName }) => (
  <>
    <Head>
      <title>{`${pageName} | Rescoe`}</title>
      <meta name="viewport" content="initial-scale=1.0, width=device-width" />
    </Head>
    <a className="skip" href="#content">Aller au contenu</a>
    <Header />
    <Container className={pageName==="Accueil"?"canvas origin-home":"canvas"} id="content" maxW="container.xl" px={{base:5,md:9}} py={4} as="main" minH="70vh">
      {children}
    </Container>
    <Footer />
  </>
);

export default Default;
