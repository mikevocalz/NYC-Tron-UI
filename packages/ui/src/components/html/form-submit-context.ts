import {createContext} from "react";

export const FormSubmitContext=createContext<(()=>void)|null>(null);
