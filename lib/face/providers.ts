import { runFacePP } from "./facepp";
import { runAWS } from "./aws";
import { FaceResult, ProviderName } from "./types";

type Provider = {
  name: ProviderName;
  enabled: boolean;
  order: number;
  weight: number;
  run: (idUrl: string, selfieUrl: string) => Promise<FaceResult>;
};

export const providers: Provider[] = [
  {
    name: "aws",
    enabled: true,
    order: 1,
    weight: 1,
    run: runAWS,
  },
  {
    name: "facepp",
    enabled: true,
    order: 2,
    weight: 1,
    run: runFacePP,
  },
];