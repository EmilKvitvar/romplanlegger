// setter ikon og versjonsinfo på Windows-exe uten wine
const fs=require('fs'),ResEdit=require('resedit');
const exePath=process.argv[2];
const exe=ResEdit.NtExecutable.from(fs.readFileSync(exePath),{ignoreCert:true});
const res=ResEdit.NtExecutableResource.from(exe);
const ico=ResEdit.Data.IconFile.from(fs.readFileSync('icon.ico'));
const groups=ResEdit.Resource.IconGroupEntry.fromEntries(res.entries);
const gid=groups.length?groups[0].id:1,lang=groups.length?groups[0].lang:1033;
ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries,gid,lang,ico.icons.map(i=>i.data));
const vi=ResEdit.Resource.VersionInfo.fromEntries(res.entries)[0];
vi.setStringValues({lang:1033,codepage:1200},{FileDescription:'Stua med ny sofa',ProductName:'Stua med ny sofa',CompanyName:'Emil',LegalCopyright:'Emil',OriginalFilename:'Stua med ny sofa.exe',InternalName:'Stua med ny sofa'});
vi.removeStringValue({lang:1033,codepage:1200},'Comments');
vi.setFileVersion(1,0,0,0,1033);vi.setProductVersion(1,0,0,0,1033);
vi.outputToResourceEntries(res.entries);
res.outputResource(exe);
fs.writeFileSync(exePath,Buffer.from(exe.generate()));
console.log('ikon satt');
