const { ExchangeService, ExchangeVersion, WebCredentials, FolderSchema, SearchFilter, WellKnownFolderName, FolderView,
    FolderId, ItemView, PropertySet, BasePropertySet, ItemSchema, Uri
} = require("ews-javascript-api");

exports.getWorkersNames = async () => {
    var service = new ExchangeService(ExchangeVersion.Exchange2010);
    service.Credentials = new WebCredentials(process.env.USERNAME, process.env.PASSWORD);
    service.Url = new Uri(process.env.URL);

    var searchFilter = new SearchFilter.IsEqualTo(FolderSchema.DisplayName, "Contacts");
    var folderView = new FolderView(10);

    try {
        const response = await service.FindFolders(new FolderId(WellKnownFolderName.PublicFoldersRoot), searchFilter, folderView);

        if (response.TotalCount > 0) {
            var contactsFolder = response.Folders[0];

            var itemView = new ItemView(50);
            itemView.PropertySet = new PropertySet(BasePropertySet.IdOnly, ItemSchema.Subject);

            const contactsResponse = await service.FindItems(contactsFolder.Id, itemView);
            const workersNames = [];

            const promises = contactsResponse.Items.map(contactItem => {
                return service.BindToItem(contactItem.Id, new PropertySet(BasePropertySet.FirstClassProperties))
                    .then(contact => {
                        workersNames.push(contact.DisplayName);
                    })
                    .catch(error => {

                    });
            });

            await Promise.all(promises);

            console.log(workersNames);
            return workersNames;

        } else {
            console.log("No 'Contacts' folder found in Public Folders.");
            return [];
        }

    } catch (error) {
        console.error("Error finding folders or contacts:", error);
        return [];
    }
};
