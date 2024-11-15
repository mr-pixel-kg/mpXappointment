# EditApi

All URIs are relative to *http://localhost:3000*

| Method | HTTP request | Description |
|------------- | ------------- | -------------|
| [**editConfigPost**](EditApi.md#editConfigPost) | **POST** /edit/config | Update configurations |
| [**editExportGet**](EditApi.md#editExportGet) | **GET** /edit/export | Export database |
| [**editImportPost**](EditApi.md#editImportPost) | **POST** /edit/import | Import database |
| [**editResetPost**](EditApi.md#editResetPost) | **POST** /edit/reset | Factory reset the system |
| [**editWorkerCreatePost**](EditApi.md#editWorkerCreatePost) | **POST** /edit/worker/create | Create a new worker |
| [**editWorkerDeleteIdDelete**](EditApi.md#editWorkerDeleteIdDelete) | **DELETE** /edit/worker/delete/{id} | Delete a worker by ID |
| [**editWorkerEditIdPut**](EditApi.md#editWorkerEditIdPut) | **PUT** /edit/worker/edit/{id} | Edit a worker by ID |


<a name="editConfigPost"></a>
# **editConfigPost**
> editConfigPost(\_edit\_config\_post\_request)

Update configurations

    Update key-value configuration settings.

### Parameters

|Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **\_edit\_config\_post\_request** | [**_edit_config_post_request**](../Models/_edit_config_post_request.md)|  | |

### Return type

null (empty response body)

### Authorization

[Token](../README.md#Token)

### HTTP request headers

- **Content-Type**: application/json
- **Accept**: Not defined

<a name="editExportGet"></a>
# **editExportGet**
> editExportGet()

Export database

    Export the current database file.

### Parameters
This endpoint does not need any parameter.

### Return type

null (empty response body)

### Authorization

[Token](../README.md#Token)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: Not defined

<a name="editImportPost"></a>
# **editImportPost**
> editImportPost(file)

Import database

    Upload a new database file to replace the current one.

### Parameters

|Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **file** | **File**| The new database file to upload. | [optional] [default to null] |

### Return type

null (empty response body)

### Authorization

[Token](../README.md#Token)

### HTTP request headers

- **Content-Type**: multipart/form-data
- **Accept**: Not defined

<a name="editResetPost"></a>
# **editResetPost**
> editResetPost()

Factory reset the system

    Perform a factory reset of the system, deleting all data.

### Parameters
This endpoint does not need any parameter.

### Return type

null (empty response body)

### Authorization

[Token](../README.md#Token)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: Not defined

<a name="editWorkerCreatePost"></a>
# **editWorkerCreatePost**
> editWorkerCreatePost(link, username, email, role, image)

Create a new worker

    Create a new worker by uploading their information and profile picture.

### Parameters

|Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **link** | **String**| A unique link identifier for the worker. | [optional] [default to null] |
| **username** | **String**| The username of the worker. | [optional] [default to null] |
| **email** | **String**| The worker&#39;s email address. | [optional] [default to null] |
| **role** | **String**| The worker&#39;s role in the system. | [optional] [default to null] |
| **image** | **File**| Profile picture of the worker. | [optional] [default to null] |

### Return type

null (empty response body)

### Authorization

[Token](../README.md#Token)

### HTTP request headers

- **Content-Type**: multipart/form-data
- **Accept**: Not defined

<a name="editWorkerDeleteIdDelete"></a>
# **editWorkerDeleteIdDelete**
> editWorkerDeleteIdDelete(id)

Delete a worker by ID

    Delete a worker by their unique ID.

### Parameters

|Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **id** | **Integer**| The unique ID of the worker to delete. | [default to null] |

### Return type

null (empty response body)

### Authorization

[Token](../README.md#Token)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: Not defined

<a name="editWorkerEditIdPut"></a>
# **editWorkerEditIdPut**
> editWorkerEditIdPut(id, link, username, email, role, image)

Edit a worker by ID

    Update the information and profile picture of a worker by their unique ID.

### Parameters

|Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **id** | **Integer**| The unique ID of the worker to edit. | [default to null] |
| **link** | **String**| A unique link identifier for the worker. | [optional] [default to null] |
| **username** | **String**| The username of the worker. | [optional] [default to null] |
| **email** | **String**| The worker&#39;s email address. | [optional] [default to null] |
| **role** | **String**| The worker&#39;s role in the system. | [optional] [default to null] |
| **image** | **File**| Updated profile picture of the worker. | [optional] [default to null] |

### Return type

null (empty response body)

### Authorization

[Token](../README.md#Token)

### HTTP request headers

- **Content-Type**: multipart/form-data
- **Accept**: Not defined

