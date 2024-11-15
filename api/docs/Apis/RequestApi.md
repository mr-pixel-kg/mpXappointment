# RequestApi

All URIs are relative to *http://localhost:3000*

| Method | HTTP request | Description |
|------------- | ------------- | -------------|
| [**requestAppointmentPost**](RequestApi.md#requestAppointmentPost) | **POST** /request/appointment | Add a new appointment |
| [**requestCancelDelete**](RequestApi.md#requestCancelDelete) | **DELETE** /request/cancel | Cancel an existing appointment |


<a name="requestAppointmentPost"></a>
# **requestAppointmentPost**
> requestAppointmentPost(AppointmentRequest)

Add a new appointment

    Create a new appointment in the calendar.

### Parameters

|Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **AppointmentRequest** | [**AppointmentRequest**](../Models/AppointmentRequest.md)|  | |

### Return type

null (empty response body)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: application/json
- **Accept**: Not defined

<a name="requestCancelDelete"></a>
# **requestCancelDelete**
> requestCancelDelete(token, worker\_email)

Cancel an existing appointment

    Remove an existing appointment from the calendar using the worker&#39;s email and token.

### Parameters

|Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **token** | **String**| Token to authorize the request. | [default to null] |
| **worker\_email** | **String**| Email of the worker associated with the appointment. | [default to null] |

### Return type

null (empty response body)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: Not defined

