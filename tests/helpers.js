import {expect} from '@playwright/test';
export const photo={name:'aube.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAADAAAAAgCAIAAADbtmxLAAAOtElEQVR4nA3OgcrBWgAA4PuMt4UWWmihhRZaaKGF1qw16zTrNOs0a81amyRJkiRJkiRJkiTdp7j/9wTfP/9iAoaJIUyKYDKOKVEMxDGVwLQEBlOYTmJGGkNZzKQwK4fZBcyhMbeIeWXMZ7BxBZvUsCmLzerYvIktOGzZwlYdbM1jGwHbithOwvYydlCwI8BOKnbWsAvErjp2M7A7wh4m9rSwl429HezjYl8P+/nYf//8GxawsBgKS5GwjIeVaBjEwyoR1hJhmArrZNhIh1E2bFJhKxe2C2GHDrvFsFcO+0x4XAlPauEpG57Vw/NmeMGFl63wqhNe8+GNEN6K4Z0U3svhgxI+gvBJDZ+18AWGr3r4ZoTvKPwww08r/LLDbyf8ccNfL/zzw38hXMBwMYRLEVzGcSWKgziuEriWwGEK10ncSOMoi5sUbuVwu4A7NO4Wca+M+ww+ruCTGj5l8VkdnzfxBYcvW/iqg695fCPgWxHfSfhexg8KfgT4ScXPGn6B+FXHbwZ+R/jDxJ8W/rLxt4N/XPzr4T8f/wvFBCwmhmJSJCbjMSUaA/GYSsS0RAymYjoZM9IxlI2ZVMzKxexCzKFjbjHmlWM+ExtXYpNabMrGZvXYvBlbcLFlK7bqxNZ8bCPEtmJsJ8X2cuygxI4gdlJjZy12gbGrHrsZsTuKPczY04q97NjbiX3c2NeL/fzYX4gQMEIMEVKEkHFCiRIgTqgEoSUImCJ0kjDSBMoSJkVYOcIuEA5NuEXCKxM+Q4wrxKRGTFliVifmTWLBEcsWseoQa57YCMRWJHYSsZeJg0IcAXFSibNGXCBx1YmbQdwR8TCJp0W8bOLtEB+X+HrEzyf+QkkBS4qhpBRJynhSiSZBPKkSSS2RhKmkTiaNdBJlkyaVtHJJu5B06KRbTHrlpM8kx5XkpJacsslZPTlvJhdcctlKrjrJNZ/cCMmtmNxJyb2cPCjJI0ie1ORZS15g8qonb0byjpIPM/m0ki87+XaSHzf59ZI/P/kXIgWMFEOkFCFlnFSiJIiTKkFqCRKmSJ0kjTSJsqRJkVaOtAukQ5NukfTKpM+Q4wo5qZFTlpzVyXmTXHDkskWuOuSaJzcCuRXJnUTuZfKgkEdAnlTyrJEXSF518maQd0Q+TPJpkS+bfDvkxyW/Hvnzyb9QRsAyYigjRTIynlGiGRDPqERGS2RgKqOTGSOdQdmMSWWsXMYuZBw64xYzXjnjM5lxJTOpZaZsZlbPzJuZBZdZtjKrTmbNZzZCZitmdlJmL2cOSuYIMic1c9YyF5i56pmbkbmjzMPMPK3My868nczHzXy9zM/P/IUoAaPEECVFKBmnlCgF4pRKUFqCgilKJykjTaEsZVKUlaPsAuXQlFukvDLlM9S4Qk1q1JSlZnVq3qQWHLVsUasOteapjUBtRWonUXuZOijUEVAnlTpr1AVSV526GdQdUQ+TelrUy6beDvVxqa9H/XzqL5QXsLwYykuRvIznlWgexPMqkdcSeZjK62TeSOdRNm9SeSuXtwt5h867xbxXzvtMflzJT2r5KZuf1fPzZn7B5Zet/KqTX/P5jZDfivmdlN/L+YOSP4L8Sc2ftfwF5q96/mbk7yj/MPNPK/+y828n/3HzXy//8/N/IVrAaDFESxFaxmklSoM4rRK0lqBhitZJ2kjTKEubFG3laLtAOzTtFmmvTPsMPa7Qkxo9ZelZnZ436QVHL1v0qkOveXoj0FuR3kn0XqYPCn0E9Emlzxp9gfRVp28GfUf0w6SfFv2y6bdDf1z669E/n/4LlQSsJIZKUqQk4yUlWgLxkkqUtEQJpko6WTLSJZQtmVTJypXsQsmhS26x5JVLPlMaV0qTWmnKlmb10rxZWnClZau06pTWfGkjlLZiaSeV9nLpoJSOoHRSS2etdIGlq166GaU7Kj3M0tMqvezS2yl93NLXK/380l+IETBGDDFShJFxRokyIM6oBKMlGJhidJIx0gzKMibFWDnGLjAOzbhFxiszPsOMK8ykxkxZZlZn5k1mwTHLFrPqMGue2QjMVmR2ErOXmYPCHAFzUpmzxlwgc9WZm8HcEfMwmafFvGzm7TAfl/l6zM9n/kJVAauKoaoUqcp4VYlWQbyqElUtUYWpqk5WjXQVZasmVbVyVbtQdeiqW6x65arPVMeV6qRWnbLVWb06b1YXXHXZqq461TVf3QjVrVjdSdW9XD0o1SOontTqWateYPWqV29G9Y6qD7P6tKovu/p2qh+3+vWqP7/6F2IFjBVDrBRhZZxVoiyIsyrBagkWplidZI00i7KsSbFWjrULrEOzbpH1yqzPsOMKO6mxU5ad1dl5k11w7LLFrjrsmmc3ArsV2Z3E7mX2oLBHwJ5U9qyxF8hedfZmsHfEPkz2abEvm3077Mdlvx7789m/UEPAGmKoIUUaMt5Qog0Qb6hEQ0s0YKqhkw0j3UDZhkk1rFzDLjQcuuEWG1654TONcaUxqTWmbGNWb8ybjQXXWLYaq05jzTc2QmMrNnZSYy83DkrjCBontXHWGhfYuOqNm9G4o8bDbDytxstuvJ3Gx218vcbPb/yFOAHjxBAnRTgZ55QoB+KcSnBagoMpTic5I82hLGdSnJXj7ALn0Jxb5Lwy5zPcuMJNatyU5WZ1bt7kFhy3bHGrDrfmuY3AbUVuJ3F7mTso3BFwJ5U7a9wFcleduxncHXEPk3ta3Mvm3g73cbmvx/187i/UFrC2GGpLkbaMt5VoG8TbKtHWEm2Yautk20i3UbZtUm0r17YLbYduu8W2V277THtcaU9q7SnbntXb82Z7wbWXrfaq017z7Y3Q3ortndTey+2D0j6C9kltn7X2BbavevtmtO+o/TDbT6v9sttvp/1x21+v/fPbfyFewHgxxEsRXsZ5JcqDOK8SvJbgYYrXSd5I8yjLmxRv5Xi7wDs07xZ5r8z7DD+u8JMaP2X5WZ2fN/kFxy9b/KrDr3l+I/Bbkd9J/F7mDwp/BPxJ5c8af4H8VedvBn9H/MPknxb/svm3w39c/uvxP5//C3UFrCuGulKkK+NdJdoF8a5KdLVEF6a6Otk10l2U7ZpU18p17ULXobtuseuVuz7THVe6k1p3ynZn9e682V1w3WWru+p013x3I3S3Yncndfdy96B0j6B7UrtnrXuB3avevRndO+o+zO7T6r7s7tvpftzu1+v+/O5fSBIwSQxJUkSScUmJSiAuqYSkJSSYknRSMtISykomJVk5yS5IDi25RckrSz4jjSvSpCZNWWlWl+ZNacFJy5a06khrXtoI0laUdpK0l6WDIh2BdFKlsyZdoHTVpZsh3ZH0MKWnJb1s6e1IH1f6etLPl/5CPQHriaGeFOnJeE+J9kC8pxI9LdGDqZ5O9ox0D2V7JtWzcj270HPonlvseeWez/TGld6k1puyvVm9N2/2Flxv2eqtOr0139sIva3Y20m9vdw7KL0j6J3U3lnrXWDvqvduRu+Oeg+z97R6L7v3dnoft/f1ej+/9xcCAgbEEJAiQMaBEgUgDlQCaAkAU0AngZEGKAtMClg5YBeAQwO3CLwy8BkwroBJDUxZMKuDeRMsOLBsgVUHrHmwEcBWBDsJ7GVwUMARgJMKzhq4QHDVwc0AdwQeJnha4GWDtwM+Lvh64OeDv1BfwPpiqC9F+jLeV6J9EO+rRF9L9GGqr5N9I91H2b5J9a1c3y70HbrvFvteue8z/XGlP6n1p2x/Vu/Pm/0F11+2+qtOf833N0J/K/Z3Un8v9w9K/wj6J7V/1voX2L/q/ZvRv6P+w+w/rf7L7r+d/sftf73+z+//haCAQTEEpQiUcahEIYhDlYBaAsIU1ElopCHKQpOCVg7aBejQ0C1Crwx9Bo4rcFKDUxbO6nDehAsOLltw1YFrHm4EuBXhToJ7GR4UeATwpMKzBi8QXnV4M+AdwYcJnxZ82fDtwI8Lvx78+fAvNBCwgRgaSJGBjA+U6ADEByox0BIDmBro5MBID1B2YFIDKzewCwOHHrjFgVce+MxgXBlMaoMpO5jVB/PmYMENlq3BqjNY84ONMNiKg5002MuDgzI4gsFJHZy1wQUOrvrgZgzuaPAwB09r8LIHb2fwcQdfb/DzB38hJGBIDCEpgmQcKVEE4kglkJZAMIV0EhlphLLIpJCVQ3YBOTRyi8grI59B4wqa1NCURbM6mjfRgkPLFlp10JpHGwFtRbST0F5GBwUdATqp6KyhC0RXHd0MdEfoYaKnhV42ejvo46Kvh34++gsNBWwohoZSZCjjQyU6BPGhSgy1xBCmhjo5NNJDlB2a1NDKDe3C0KGHbnHolYc+MxxXhpPacMoOZ/XhvDlccMNla7jqDNf8cCMMt+JwJw338vCgDI9geFKHZ214gcOrPrwZwzsaPszh0xq+7OHbGX7c4dcb/vzhX8gWMFsM2VLElnFbidogbquErSVsmLJ10jbSNsraJmVbOdsu2A5tu0XbK9s+Y48r9qRmT1l7VrfnTXvB2cuWverYa97eCPZWtHeSvZftg2IfgX1S7bNmX6B91e2bYd+R/TDtp2W/bPvt2B/X/nr2z7f/QiMBG4mhkRQZyfhIiY5AfKQSIy0xgqmRTo6M9AhlRyY1snIjuzBy6JFbHHnlkc+MxpXRpDaasqNZfTRvjhbcaNkarTqjNT/aCKOtONpJo708OiijIxid1NFZG13g6KqPbsbojkYPc/S0Ri979HZGH3f09UY/f/QX8gTME0OeFPFk3FOiHoh7KuFpCQ+mPJ30jLSHsp5JeVbOswueQ3tu0fPKns9444o3qXlT1pvVvXnTW3DesuWtOt6a9zaCtxW9neTtZe+geEfgnVTvrHkX6F1172Z4d+Q9TO9peS/bezvex/W+nvfzvb9QIGCBGAqkSCDjgRINQDxQiUBLBDAV6GRgpAOUDUwqsHKBXQgcOnCLgVcOfCYYV4JJLZiywawezJvBgguWrWDVCdZ8sBGCrRjspGAvBwclOILgpAZnLbjA4KoHNyO4o+BhBk8reNnB2wk+bvD1gp8f/Pc/XlF3l923siUAAAAASUVORK5CYII=','base64')};
export async function ready(page) {
  await page.goto('./');
  await expect(page.getByRole('heading',{name:'MHA Start'})).toBeVisible();
  await expect(page.locator('[data-section=favorites]')).toBeVisible();
}
export function settings(page){return page.locator('#settings');}
export async function tab(page,name) {
  if(!await settings(page).isVisible())await page.getByRole('button',{name:'Réglages',exact:true}).click();
  await settings(page).getByRole('button',{name,exact:true}).click();
  return settings(page);
}
export async function closeSettings(page) {
  if(await settings(page).isVisible())await settings(page).getByRole('button',{name:'Fermer les réglages'}).click();
}
export const widget=(page,type)=>page.locator('[data-widget-type='+type+']').first();
export const modal=page=>page.locator('#modal');
export const persistence=async(page,read)=>expect.poll(()=>page.evaluate(read)).toBeTruthy();
export const cities={results:[{name:'Montréal',admin1:'Québec',country:'Canada',latitude:45.5,longitude:-73.6}]};
export const forecast={
  current:{time:'2026-11-25T08:15',temperature_2m:9,apparent_temperature:7,weather_code:2,wind_speed_10m:14,is_day:1},
  hourly:{time:['2026-11-25T08:00','2026-11-25T09:00','2026-11-25T10:00'],temperature_2m:[9,10,11],precipitation_probability:[15,20,35],weather_code:[2,2,3]},
  daily:{time:['2026-11-25','2026-11-26','2026-11-27'],temperature_2m_min:[3,4,2],temperature_2m_max:[11,12,9],weather_code:[2,3,61],precipitation_probability_max:[25,45,70]},
};
export async function configureWeather(page) {
  await widget(page,'weather').getByRole('button',{name:'Choisir une ville'}).click();
  const dialog=modal(page);
  await dialog.getByRole('searchbox').fill('Montréal');
  await dialog.getByRole('button',{name:'Chercher',exact:true}).click();
  await dialog.getByRole('button',{name:/Montréal, Québec/}).click();
  await dialog.getByRole('button',{name:'Enregistrer'}).click();
}
export async function mockNetwork(page,{failure=false,delay=0}={}) {
  await page.addInitScript(({cities,forecast,failure,delay})=>{
    const realFetch=window.fetch.bind(window);
    window.fetch=async(request,options)=>{
      const url=new URL(request instanceof Request?request.url:request,location.href);
      if(url.hostname==='geocoding-api.open-meteo.com'&&url.pathname==='/v1/search'&&url.searchParams.get('name')==='Montréal') return Response.json(cities);
      if(url.hostname==='api.open-meteo.com'&&url.pathname==='/v1/forecast'&&url.searchParams.get('latitude')==='45.5') {
        if(delay)await new Promise(resolve=>setTimeout(resolve,delay));
        return failure?Response.json({}, {status:503}):Response.json(forecast);
      }
      if(url.hostname==='api.github.com'&&url.pathname==='/repos/octocat/Hello-World/issues') return Response.json([
        {number:15,title:'Une issue ouverte',updated_at:'2026-11-25T15:21:00Z',labels:[{name:'ui'}]},
        {number:16,title:'Une pull request',updated_at:'2026-11-25T16:21:00Z',labels:[{name:'tests'}],pull_request:{}},
      ]);
      return realFetch(request,options);
    };
  },{cities,forecast,failure,delay});
}
