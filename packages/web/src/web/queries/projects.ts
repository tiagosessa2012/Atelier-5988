import { orpc } from '../lib/api';

export const publishedList = orpc.projects.list.queryOptions({staleTime:15_000,retry:1,refetchInterval:45_000});
export const publishedProject = (slug:string) => orpc.projects.detail.queryOptions({input:{slug},enabled:!!slug,staleTime:15_000,retry:1});
export const cmsSession = orpc.cms.session.queryOptions({retry:false,staleTime:0});
export const cmsList = orpc.cms.list.queryOptions({retry:1});
export const cmsProject = (slug:string) => orpc.cms.detail.queryOptions({input:{slug},enabled:!!slug,retry:1,gcTime:0});
export const saveProject = orpc.cms.save.mutationOptions();
export const signProjectUpload = orpc.cms.upload.mutationOptions();
export const setCmsPassword = orpc.cms.setPassword.mutationOptions();
