# Documentation for mpXappointment API

<a name="documentation-for-api-endpoints"></a>
## Documentation for API Endpoints

All URIs are relative to *http://localhost:3000*

| Class | Method | HTTP request | Description |
|------------ | ------------- | ------------- | -------------|
| *AuthApi* | [**authCheckGet**](Apis/AuthApi.md#authcheckget) | **GET** /auth/check | Check authentication status |
*AuthApi* | [**authLoginPost**](Apis/AuthApi.md#authloginpost) | **POST** /auth/login | Login user |
| *ConfigApi* | [**configGetKeyPost**](Apis/ConfigApi.md#configgetkeypost) | **POST** /config/get/{key} | Get specific configuration |
*ConfigApi* | [**configListGet**](Apis/ConfigApi.md#configlistget) | **GET** /config/list | List all configurations |
| *EditApi* | [**editConfigPost**](Apis/EditApi.md#editconfigpost) | **POST** /edit/config | Update configurations |
*EditApi* | [**editExportGet**](Apis/EditApi.md#editexportget) | **GET** /edit/export | Export database |
*EditApi* | [**editImportPost**](Apis/EditApi.md#editimportpost) | **POST** /edit/import | Import database |
*EditApi* | [**editResetPost**](Apis/EditApi.md#editresetpost) | **POST** /edit/reset | Factory reset the system |
*EditApi* | [**editWorkerCreatePost**](Apis/EditApi.md#editworkercreatepost) | **POST** /edit/worker/create | Create a new worker |
*EditApi* | [**editWorkerDeleteIdDelete**](Apis/EditApi.md#editworkerdeleteiddelete) | **DELETE** /edit/worker/delete/{id} | Delete a worker by ID |
*EditApi* | [**editWorkerEditIdPut**](Apis/EditApi.md#editworkereditidput) | **PUT** /edit/worker/edit/{id} | Edit a worker by ID |
| *FetchApi* | [**fetchCalendarIdGet**](Apis/FetchApi.md#fetchcalendaridget) | **GET** /fetch/calendar/{id} | Get appointments |
*FetchApi* | [**fetchPfpIdGet**](Apis/FetchApi.md#fetchpfpidget) | **GET** /fetch/pfp/{id} | Get a worker's profile picture by their ID |
*FetchApi* | [**fetchWorkerLinkGet**](Apis/FetchApi.md#fetchworkerlinkget) | **GET** /fetch/worker/{link} | Get a specific worker by their unique link |
*FetchApi* | [**fetchWorkersGet**](Apis/FetchApi.md#fetchworkersget) | **GET** /fetch/workers | Get all workers |
| *RequestApi* | [**requestAppointmentPost**](Apis/RequestApi.md#requestappointmentpost) | **POST** /request/appointment | Add a new appointment |
*RequestApi* | [**requestCancelDelete**](Apis/RequestApi.md#requestcanceldelete) | **DELETE** /request/cancel | Cancel an existing appointment |


<a name="documentation-for-models"></a>
## Documentation for Models

 - [Admin](./Models/Admin.md)
 - [AppointmentRequest](./Models/AppointmentRequest.md)
 - [AppointmentRequest_identityInfo](./Models/AppointmentRequest_identityInfo.md)
 - [Config](./Models/Config.md)
 - [Worker](./Models/Worker.md)
 - [_auth_login_post_200_response](./Models/_auth_login_post_200_response.md)
 - [_edit_config_post_request](./Models/_edit_config_post_request.md)
 - [_fetch_calendar__id__get_200_response_inner](./Models/_fetch_calendar__id__get_200_response_inner.md)


<a name="documentation-for-authorization"></a>
## Documentation for Authorization

<a name="Token"></a>
### Token

- **Type**: API key
- **API key parameter name**: Authorization
- **Location**: HTTP header

