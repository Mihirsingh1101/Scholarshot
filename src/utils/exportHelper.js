import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export const generateRIS = (paper) => {
  return `TY  - JOUR\nT1  - ${paper.title}\nAU  - ${paper.authors}\nPY  - ${paper.year}\nJO  - ${paper.journal}\nER  - `;
};

export const exportCitation = async (paper, managerName) => {
  try {
    const risContent = generateRIS(paper);
    const fileUri = FileSystem.cacheDirectory + `${paper.id}_citation.ris`;
    await FileSystem.writeAsStringAsync(fileUri, risContent, { encoding: FileSystem.EncodingType.UTF8 });
    
    const isAvailable = await Sharing.isAvailableAsync();
    if (isAvailable) {
      await Sharing.shareAsync(fileUri, {
        mimeType: 'application/x-research-info-systems',
        dialogTitle: `Export to ${managerName}`,
        UTI: 'public.plain-text'
      });
    } else {
      alert('Sharing is not available on this device');
    }
  } catch (e) {
    console.error(e);
    alert(`Failed to export to ${managerName}`);
  }
};
