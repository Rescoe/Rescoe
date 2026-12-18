import React, { useState, useEffect, ChangeEvent } from "react";
import { Box, Button, Input, Text, VStack, Select, Image } from "@chakra-ui/react";
import { useWalletFetch } from "@/hooks/useWalletFetch";
import { pinFileToIpfs } from "@/utils/pinata";
import { readProject, previewDocument } from "@/lib/legacyZip";
import detectEthereumProvider from "@metamask/detect-provider";
import contractABI from '../../../ABI/ABI_GENERATIVE_ART.json';
import Web3 from "web3";
import ABIRESCOLLECTION from '../../../ABI/ABI_Collections.json';


// Constantes de l'API Pinata
const PINATA_GATEWAY = "https://harlequin-key-marmot-538.mypinata.cloud/ipfs/";
const PINATA_API_URL = "https://api.pinata.cloud/pinning";

interface Collection {
  id: string; // Changement de bigint à string pour correspondre à la façon dont les IDs sont récupérés
  name: string;
  type: string;
  owner: string;
  address: string;
}

interface Metadata {
  artist: string;
  name: string;
  description: string;
  tags: string;
}

interface NFT {
  tokenId: string;
  owner: any; // Vous pourriez typiquement préciser le type ici (par exemple string)
  name: any; // Comme ci-dessus, spécifiez le type réel
  description: any; // Spécifiez le type ici
  price: any; // Spécifiez le type ou utilisez un type numérique
  tags: any; // Envisagez d'utiliser un tableau de chaînes si c'est nécessaire
  mintContractAddress: string;
  tokenURI: any; // Si vous avez un type spécifique pour tokenURI, utilisez-le.
}

interface CollectionDetails {
  collectionAddress: string;
  collectionType: string;
}

const GenerativeArtUploader: React.FC = () => {
  const walletFetch = useWalletFetch();
  const contractRESCOLLECTION = process.env.NEXT_PUBLIC_RESCOLLECTIONS_CONTRACT as string;

  const [canvasName, setCanvasName] = useState<string>('');
  const [file, setFile] = useState<File | null>(null);
  const [animationUrl, setAnimationUrl] = useState<string>("");

  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [ipfsHash, setIpfsHash] = useState<string | null>(null);
  const [seed, setSeed] = useState<string>("");
  const [uploadMessage, setUploadMessage] = useState<string>("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [selectedCollectionId, setSelectedCollectionId] = useState<string | null>(null);
  const [editions, setEditions] = useState<number>(1);
  const [accounts, setAccounts] = useState<string[]>([]);
  const [web3, setWeb3] = useState<Web3 | null>(null);
  const [provider, setProvider] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [isMinting, setIsMinting] = useState<boolean>(false);
  const [imageBlob, setImageBlob] = useState<Blob | null>(null);
  const [metadata, setMetadata] = useState<Metadata>({ artist: "", name: "", description: "", tags: "" });

  useEffect(() => {
    const setupWeb3 = async () => {
      const detectedProvider = (await detectEthereumProvider()) as any;
      if (detectedProvider) {
        setProvider(detectedProvider);
        const web3Instance = new Web3(detectedProvider);
        setWeb3(web3Instance);
        const userAccounts: string[] = await detectedProvider.request({ method: "eth_accounts" });
        setAccounts(userAccounts);
      } else {
        console.error("MetaMask not detected");
      }
    };
    setupWeb3();
  }, []);

  const [reading,setReading]=useState(false);
  const [captureUrl,setCaptureUrl]=useState("");
  useEffect(()=>{
    if(!imageBlob)return;
    const url=URL.createObjectURL(imageBlob);
    setCaptureUrl(url);
    return ()=>URL.revokeObjectURL(url);
  },[imageBlob]);
  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const input=event.target.files?.[0];
    if(!input || reading)return;
    setReading(true);setPreviewUrl(null);setIpfsHash(null);setFile(null);setImageBlob(null);setCaptureUrl("");
    try {
      if(input.size>8388608)throw Error();
      const project=await readProject(new Uint8Array(await input.arrayBuffer()));
      setPreviewUrl(previewDocument(project));
      setFile(input);
      setUploadMessage("Aperçu isolé. Les ressources réseau sont désactivées.");
    } catch {setUploadMessage("ZIP refusé. Un index.html, 100 fichiers et 8 Mio décompressés maximum, sans chemin relatif parent.");}
    finally{setReading(false)}
  };

  const fetchCollections = async () => {
    if (!web3) return;
    try {
      setLoading(true);
      const accounts = await web3.eth.getAccounts();
      const userAddress = accounts[0];
      const contract = new web3.eth.Contract(ABIRESCOLLECTION, contractRESCOLLECTION);
      const result = await contract.methods.getCollectionsByUser(userAddress).call();
      if (Array.isArray(result)) {
        const filteredCollections = result.map((collection: any) => ({
          id: collection[0].toString(),
          name: collection[1],
          type: collection[2],
          owner: collection[3],
          address: collection[4],
        })).filter((collection) => collection.type === "Generative");
        setCollections(filteredCollections);
      } else {
        console.error('Unexpected result format:');
      }
    } catch (err) {
      console.error("Error fetching collections:");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (accounts.length > 0) fetchCollections();
  }, [accounts]);

  const frame=React.useRef<HTMLIFrameElement>(null);
  const requested=React.useRef(0);
  useEffect(()=>{
    const receive=async (event:MessageEvent)=>{
      if(!frame.current || event.source!==frame.current.contentWindow || event.origin!=="null" ||
        Date.now()>=requested.current || event.data?.type!=="png")return;
      requested.current=0;
      const blob=event.data.blob;
      if(!(blob instanceof Blob) || blob.type!=="image/png" || blob.size>3145728)return;
      const bytes=new Uint8Array(await blob.slice(0,24).arrayBuffer());
      if(bytes.length!==24 || bytes.slice(0,8).join()!=="137,80,78,71,13,10,26,10")return;
      const view=new DataView(bytes.buffer);
      if(view.getUint32(16)>4096||view.getUint32(20)>4096)return;
      setImageBlob(blob);
      setUploadMessage("Capture PNG disponible.");
    };
    window.addEventListener("message",receive);
    return ()=>window.removeEventListener("message",receive);
  },[]);
  const captureCanvas=()=>{
    requested.current=Date.now()+5000;
    setUploadMessage("Capture du canevas demandée. Sans canevas, choisissez un aperçu PNG.");
    frame.current?.contentWindow?.postMessage({type:"capture",id:canvasName},"*");
  };

  const renderPreview = () => {
    if (previewUrl) {
      return (
        <iframe
          id="generativeArtIframe"
          ref={frame}
          sandbox="allow-scripts"
          referrerPolicy="no-referrer"
          srcDoc={previewUrl}
          title="Aperçu Génératif"
          width="250px"
          height="250px"
          style={{ border: 'none' }}
        />
      );
    }
    return <Text>Pas de fichier index.html trouvé dans le ZIP.</Text>;
  };

  const uploadToIPFS = async () => {
    if (!file) {
      console.error('No ZIP file selected');
      return;
    }

    try {
      const {files,index}=await readProject(new Uint8Array(await file.arrayBuffer()));
      // Individual CIDs cannot represent a directory. Keep the compatibility uploader
      // disabled until the server supplies a verified root CID and a read-back check.
      if(process.env.NEXT_PUBLIC_LEGACY_ZIP_UPLOAD!=="individual-files")return;
      const cids:string[]=[];
      for(const path of [index,...Array.from(files.keys()).filter(p=>p!==index)]){
        cids.push(await pinFileToIpfs(walletFetch,new Blob([new Uint8Array(files.get(path)!)]),path));
      }
      const CID=cids[0];
      const animationUrl = `https://ipfs.io/ipfs/${CID}/index.html`;
      const ipfsHash = cids.join(',');
      const artData = {
        name: canvasName,
        artist: metadata.artist,
        description: metadata.description,
        tags: metadata.tags.split(','),
        imageUrl: imageBlob ? URL.createObjectURL(imageBlob) : '',
        collectionId: selectedCollectionId,
        editions,
      };

      //console.log('Art data:', artData);
      //console.log('IPFS URL:', animationUrl);
      //console.log('Uploaded CIDs:', ipfsHash);
      setIpfsHash(CID);
    } catch (error) {
      console.error('Error processing ZIP file:');
    }
  };

  const ArtisteInitialize = async () => {
    //console.log("CID avant minting:", ipfsHash);
    //console.log("selectedCollectionId:", selectedCollectionId);

    if (!ipfsHash || !selectedCollectionId) {
      alert("Veuillez uploader le projet et sélectionner une collection.");
      return;
    }

    if (!web3) {
      console.error("Web3 is not initialized.");
      return;
    }

    setUploadMessage("Mint en cours...");
    setIsMinting(true);

    try {
      const accounts = await web3.eth.getAccounts();
      if (!accounts[0]) {
        throw new Error("Aucun compte Ethereum détecté.");
      }

      const contractResCollection = new web3.eth.Contract(ABIRESCOLLECTION, contractRESCOLLECTION);

      // Typage du résultat pour s'assurer qu'il correspond à notre interface
      const collectionDetails: CollectionDetails = await contractResCollection.methods.getCollection(selectedCollectionId).call();

      let collectionMintAddress: string | null = null;

      if (Array.isArray(collectionDetails)) {
        collectionMintAddress = collectionDetails[4] || null;
      } else {
        collectionMintAddress = collectionDetails.collectionAddress || null; // Assurez-vous que collectionDetails a le bon type
      }

      if (!collectionMintAddress || !web3.utils.isAddress(collectionMintAddress)) {
        throw new Error(`Adresse de contrat invalide : ${collectionMintAddress}`);
      }

      const mintContract = new web3.eth.Contract(contractABI, collectionMintAddress);

      const isInitialized = await mintContract.methods.isInitialized().call();
      if (!isInitialized) {
        await mintContract.methods.initialize(ipfsHash, editions).send({ from: accounts[0] });
      }
      //console.log("Mint réussi !");
    } catch (error) {
      console.error("Erreur lors du minting :");
      alert(`Erreur lors du minting :`);
    } finally {
      setIsMinting(false);
    }
  };

  const mintIterations = async (editions: number) => { // Typage du paramètre éditions
    if (!ipfsHash || !web3) {
      console.error("IPFS hash inapproprié ou Web3 non initialisé.");
      return;
    }

    try {
      const accounts = await web3.eth.getAccounts();
      if (!accounts[0]) {
        throw new Error("Aucun compte Ethereum détecté.");
      }

      const contractResCollection = new web3.eth.Contract(ABIRESCOLLECTION, contractRESCOLLECTION);
      const collectionDetails: CollectionDetails = await contractResCollection.methods.getCollection(selectedCollectionId).call();

      let collectionMintAddress: string | null = null;

      if (Array.isArray(collectionDetails)) {
        collectionMintAddress = collectionDetails[4] || null;
      } else {
        collectionMintAddress = collectionDetails.collectionAddress || null;
      }

      if (!collectionMintAddress || !web3.utils.isAddress(collectionMintAddress)) {
        throw new Error(`Adresse de contrat invalide : ${collectionMintAddress}`);
      }

      const mintContract = new web3.eth.Contract(contractABI, collectionMintAddress);

      const editionsAsNumber = Number(editions);
      if (isNaN(editionsAsNumber) || editionsAsNumber <= 0) {
        throw new Error("Le nombre d'éditions doit être un nombre positif valide.");
      }

      for (let i = 0; i < editionsAsNumber; i++) {
        //console.log(`Minting édition ${i + 1}...`);
        const mintResult = await mintContract.methods
          .mint(ipfsHash) // Vous devriez passer la bonne URL ou l'IPFS ici
          .send({ from: accounts[0] });

        if (!mintResult.events?.NFTMinted?.returnValues?.tokenId) {
          throw new Error("Token ID non trouvé dans l'événement de minting.");
        }

        const tokenId = mintResult.events.NFTMinted.returnValues.tokenId;
        //console.log(`Mint réussi pour Token ID: ${tokenId}`);
      }

      alert(`Félicitations ! Vous avez minté ${editionsAsNumber} éditions.`);
    } catch (error) {
      console.error("Erreur lors du minting des itérations :");
      alert(`Erreur lors de l'opération de mint:`);
    }
  };



  const handleMetadataChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setMetadata((prev) => ({ ...prev, [name]: value }));
  };

  return (
    <VStack spacing={4} p={5}>
      <Input
        type="file"
        accept=".zip"
        isDisabled={reading}
        onChange={handleFileChange}
        mb={4}
      />

      <Text role="status">{uploadMessage}</Text>
      {renderPreview()}
      <label>Aperçu PNG (3 Mio maximum)<Input type="file" accept="image/png" onChange={e=>{const png=e.target.files?.[0];if(png?.type==="image/png" && png.size<=3145728)setImageBlob(png)}} /></label>

      <Image
        src={captureUrl || undefined}
        alt="Captured Preview"
        mb={3}
        boxSize="200px"
        objectFit="cover"
      />

      <Input
        type="text"
        placeholder="Entrez le nom du canvas"
        value={canvasName}
        onChange={(e) => setCanvasName(e.target.value)}
        mb={4}
      />

      <VStack spacing={3} align="stretch">
        <Input placeholder="Artist" name="artist" value={metadata.artist} onChange={handleMetadataChange} />
        <Input placeholder="Name" name="name" value={metadata.name} onChange={handleMetadataChange} />
        <Input placeholder="Description" name="description" value={metadata.description} onChange={handleMetadataChange} />
        <Input placeholder="Tags (comma-separated)" name="tags" value={metadata.tags} onChange={handleMetadataChange} />
      </VStack>

      <Button mt={4} colorScheme="teal" onClick={captureCanvas}>
        Capture
      </Button>

      <Text>Publication ZIP suspendue. La racine IPFS du dossier reste à vérifier. Conservez votre original ou utilisez le pont Playground pour un croquis p5 autonome.</Text>
      <Button mt={4} isDisabled colorScheme="teal" onClick={uploadToIPFS}>
        Upload
      </Button>

      <Select onChange={(e) => setSelectedCollectionId(e.target.value)} placeholder="Sélectionnez une Collection">
        {collections.map((collection) => (
          <option key={collection.id} value={collection.id}>
            {collection.name}
          </option>
        ))}
      </Select>

      <Input
        type="number"
        placeholder="Nombre d'éditions"
        value={editions}
        onChange={(e) => {
          const value = Number(e.target.value);
          if (!isNaN(value) && value > 0) {
            setEditions(value);
          } else {
            setEditions(1);
          }
        }}
        mt={4}
      />

      <Button
        onClick={ArtisteInitialize}
        colorScheme="green"
        mt={4}
        isDisabled={!ipfsHash || !selectedCollectionId}
      >
        Initialize
      </Button>

      <Button
        onClick={() => mintIterations(editions)}
        colorScheme="green"
        mt={4}
        isDisabled={!ipfsHash || !selectedCollectionId || isMinting}
      >
        Mint l'art
      </Button>
    </VStack>
  );
};

export default GenerativeArtUploader;
