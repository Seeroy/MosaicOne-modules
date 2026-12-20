// the build of pdfmake that carries its own fonts has no types of its own

declare module "pdfmake/build/pdfmake.js" {
  const pdfMake: {
    addVirtualFileSystem(files: Record<string, string>): void;
    createPdf(definition: unknown): { getBuffer(): Promise<Uint8Array> };
  };
  export default pdfMake;
}

declare module "pdfmake/build/vfs_fonts.js" {
  const files: Record<string, string>;
  export default files;
}
