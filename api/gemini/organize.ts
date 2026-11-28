import { organizeItineraryOnServer } from '../../server/application/geminiItineraryService.ts';
import { createPostJsonHandler } from '../../server/http/nodeAdapter.ts';

export default createPostJsonHandler(organizeItineraryOnServer);
