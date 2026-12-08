'use server'

import { generateAnnouncementDraft } from '@/lib/openai-copy'
import type { Memorial } from '@/lib/types'

type AnnouncementInput = Pick<
  Memorial,
  | 'deceased_name'
  | 'deceased_title'
  | 'deceased_family_house'
  | 'deceased_community'
  | 'date_of_birth'
  | 'date_of_passing'
  | 'tradition'
  | 'surviving_family'
  | 'allied_families'
  | 'biography'
>

export async function generateAnnouncementAction(
  memorial: AnnouncementInput,
): Promise<string> {
  return generateAnnouncementDraft({ memorial })
}
