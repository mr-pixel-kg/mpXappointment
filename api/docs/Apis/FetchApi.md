# FetchApi

All URIs are relative to *http://localhost:3000*

| Method | HTTP request | Description |
|------------- | ------------- | -------------|
| [**fetchCalendarIdGet**](FetchApi.md#fetchCalendarIdGet) | **GET** /fetch/calendar/{id} | Get appointments |
| [**fetchPfpIdGet**](FetchApi.md#fetchPfpIdGet) | **GET** /fetch/pfp/{id} | Get a worker&#39;s profile picture by their ID |
| [**fetchWorkerLinkGet**](FetchApi.md#fetchWorkerLinkGet) | **GET** /fetch/worker/{link} | Get a specific worker by their unique link |
| [**fetchWorkersGet**](FetchApi.md#fetchWorkersGet) | **GET** /fetch/workers | Get all workers |


<a name="fetchCalendarIdGet"></a>
# **fetchCalendarIdGet**
> List fetchCalendarIdGet(id)

Get appointments

    Retrieve a list of appointments.

### Parameters

|Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **id** | **String**| Unique identifier for the worker | [default to null] |

### Return type

[**List**](../Models/_fetch_calendar__id__get_200_response_inner.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: application/json

<a name="fetchPfpIdGet"></a>
# **fetchPfpIdGet**
> File fetchPfpIdGet(id)

Get a worker&#39;s profile picture by their ID

    Retrieve the profile picture of a specific worker using their ID.

### Parameters

|Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **id** | **String**| Unique identifier for the worker | [default to null] |

### Return type

**File**

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: application/octet-stream

<a name="fetchWorkerLinkGet"></a>
# **fetchWorkerLinkGet**
> Worker fetchWorkerLinkGet(link)

Get a specific worker by their unique link

    Retrieve details of a specific worker using their unique link.

### Parameters

|Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **link** | **String**| Unique link for the worker | [default to null] |

### Return type

[**Worker**](../Models/Worker.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: application/json

<a name="fetchWorkersGet"></a>
# **fetchWorkersGet**
> List fetchWorkersGet()

Get all workers

    Retrieve a list of all workers.

### Parameters
This endpoint does not need any parameter.

### Return type

[**List**](../Models/Worker.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: application/json

