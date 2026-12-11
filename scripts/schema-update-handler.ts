import { defineEventHandler } from 'nitro/h3'
import { generateSchemaFile } from '#server/graphql/schema'

export default defineEventHandler(async () => await generateSchemaFile())
