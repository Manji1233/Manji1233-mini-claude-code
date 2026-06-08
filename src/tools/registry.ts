import { bashTool } from './bash.js'
import { editFileTool } from './editFile.js'
import { envTool } from './env.js'
import { globTool } from './glob.js'
import { httpRequestTool } from './http.js'
import { readFileTool } from './readFile.js'
import { searchTextTool } from './searchText.js'
import { writeFileTool } from './writeFile.js'
import type { LocalTool } from './types.js'

export const localTools: LocalTool[] = [
  readFileTool,
  globTool,
  searchTextTool,
  editFileTool,
  writeFileTool,
  bashTool,
  envTool,
  httpRequestTool,
]

export function findLocalTool(name: string): LocalTool | undefined {
  return localTools.find(tool => tool.definition.name === name)
}
