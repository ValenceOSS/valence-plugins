/**
 * Where slskd puts a download's files, inside its downloads folder, which is also the folder
 * Valence files it from.
 *
 * @param id - The download's id.
 * @returns The folder.
 */
const folderOf = (id: string): string => `valence/${id}`;

export { folderOf };
