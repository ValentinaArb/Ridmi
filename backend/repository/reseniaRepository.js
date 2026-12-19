import { ReseniaModel } from "../models/reseniaModel.js";
import { Repository } from "./repository.js";

export class ReseniaRepository extends Repository {
    constructor() {
        super(ReseniaModel);
    }
}