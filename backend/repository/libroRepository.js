import { LibroModel } from "../models/libroModel.js";
import { Repository } from "./repository.js";

export class LibroRepository extends Repository {
    constructor() {
        super(LibroModel);
    }
}