import { LibroService } from "../service/libroService.js";
import { BaseController } from "./baseController.js";

export class LibroController extends BaseController {
    constructor(service = new LibroService()) {
        super(service);
    }
}
