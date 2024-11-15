# ConfigApi

All URIs are relative to *http://localhost:3000*

| Method | HTTP request | Description |
|------------- | ------------- | -------------|
| [**configGetKeyPost**](ConfigApi.md#configGetKeyPost) | **POST** /config/get/{key} | Get specific configuration |
| [**configListGet**](ConfigApi.md#configListGet) | **GET** /config/list | List all configurations |


<a name="configGetKeyPost"></a>
# **configGetKeyPost**
> Config configGetKeyPost(key)

Get specific configuration

    Retrieve a specific configuration using its key.

### Parameters

|Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **key** | **String**| The unique key of the configuration to retrieve | [default to null] |

### Return type

[**Config**](../Models/Config.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: application/json

<a name="configListGet"></a>
# **configListGet**
> List configListGet()

List all configurations

    Retrieve a list of all configurations.

### Parameters
This endpoint does not need any parameter.

### Return type

[**List**](../Models/Config.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: application/json

