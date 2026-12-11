import { defineEventHandler } from 'nitro/h3'
import { useAuth } from '#server/utils/auth'

export default defineEventHandler(event => useAuth().handler(event.req))
