// The apex domain redirects to www, as it did on Vercel. Pages serves every
// custom domain from the same deployment, so the redirect lives here.
export const onRequest = async (context) => {
  const url = new URL(context.request.url);
  if (url.hostname === "peptide-south-africa.co.za") {
    url.hostname = "www.peptide-south-africa.co.za";
    return Response.redirect(url.toString(), 308);
  }
  return context.next();
};
